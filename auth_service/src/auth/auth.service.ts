import { Injectable } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AUTH_ERRORS } from '../common/errors';
import { rpcError } from '../common/rpc-error';
import { Account, AccountStatus, Profile } from '../database/entities';
import { DEFAULT_PROFILE_NAME, OAUTH_PROVIDERS } from './auth.constants';
import type {
  AuthResponse,
  LogoutResponse,
  ValidateTokenResponse,
} from './interfaces/auth-response.interface';
import type {
  LoginRequest,
  LogoutRequest,
  OAuthLoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
  ValidateTokenRequest,
  UpdateEmailRequest,
  ChangePasswordRequest,
  UpdateCredentialsResponse,
} from './interfaces/auth-grpc.interface';
import { AccountRepository } from './repositories/account.repository';
import { SessionRepository } from './repositories/session.repository';
import {
  AccessTokenPayload,
  createJwtId,
  createRefreshToken,
  getRefreshTokenExpiresAt,
  hashRefreshToken,
  toUnixMillis,
} from './token.util';

interface DecodedAccessToken {
  sub?: string;
  email?: string;
  role?: string;
  plan?: string;
  profileId?: string;
  isChildProfile?: boolean;
  parentalControlEnabled?: boolean;
  maxAllowedRating?: string;
  jti?: string;
  exp?: number;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly jwtService: JwtService,
  ) {}

  async register(request: RegisterRequest): Promise<AuthResponse> {
    const email = this.normalizeEmail(request.email);
    this.validateRegisterRequest(request, email);

    const existingAccount = await this.accountRepository.findByEmail(email);
    if (existingAccount) {
      throw rpcError(
        AUTH_ERRORS.EMAIL_ALREADY_REGISTERED,
        'El correo ya esta registrado',
        status.ALREADY_EXISTS,
      );
    }

    const passwordHash = await bcrypt.hash(request.password, 12);
    const { account, defaultProfile } =
      await this.accountRepository.createWithDefaultProfile({
        email,
        passwordHash,
        name: DEFAULT_PROFILE_NAME,
      });

    return this.issueAuthResponse(account, defaultProfile, {
      ipAddress: request.ipAddress,
      userAgent: request.userAgent,
    });
  }

  async login(request: LoginRequest): Promise<AuthResponse> {
    const email = this.normalizeEmail(request.email);
    if (!email || !request.password) {
      throw this.invalidCredentials();
    }

    const account = await this.accountRepository.findByEmail(email);
    if (!account || !account.passwordHash) {
      throw this.invalidCredentials();
    }

    this.ensureActiveAccount(account);

    const passwordMatches = await bcrypt.compare(
      request.password,
      account.passwordHash,
    );
    if (!passwordMatches) {
      throw this.invalidCredentials();
    }

    const defaultProfile = await this.getRequiredDefaultProfile(account.id);
    return this.issueAuthResponse(account, defaultProfile, {
      ipAddress: request.ipAddress,
      userAgent: request.userAgent,
      deviceInfo: request.deviceInfo,
    });
  }

  async logout(request: LogoutRequest): Promise<LogoutResponse> {
    if (!request.refreshToken) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'Refresh token requerido',
        status.UNAUTHENTICATED,
      );
    }

    const session = await this.sessionRepository.findActiveByRefreshTokenHash(
      hashRefreshToken(request.refreshToken),
    );
    if (session) {
      await this.sessionRepository.revoke(session);
    }

    return { success: true, message: 'Sesion cerrada correctamente' };
  }

  async refreshToken(request: RefreshTokenRequest): Promise<AuthResponse> {
    if (!request.refreshToken) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'Refresh token requerido',
        status.UNAUTHENTICATED,
      );
    }

    const session = await this.sessionRepository.findActiveByRefreshTokenHash(
      hashRefreshToken(request.refreshToken),
    );
    if (!session) {
      throw rpcError(
        AUTH_ERRORS.SESSION_REVOKED,
        'La sesion no esta activa',
        status.UNAUTHENTICATED,
      );
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await this.sessionRepository.revoke(session);
      throw rpcError(
        AUTH_ERRORS.REFRESH_TOKEN_EXPIRED,
        'La sesion expiro. Inicie sesion nuevamente',
        status.UNAUTHENTICATED,
      );
    }

    this.ensureActiveAccount(session.account);
    await this.sessionRepository.revoke(session);

    const defaultProfile = await this.getRequiredDefaultProfile(session.accountId);
    return this.issueAuthResponse(session.account, defaultProfile, {
      ipAddress: request.ipAddress,
      userAgent: request.userAgent,
    });
  }

  async validateToken(
    request: ValidateTokenRequest,
  ): Promise<ValidateTokenResponse> {
    if (!request.accessToken) {
      return this.invalidTokenResponse();
    }

    try {
      const payload = await this.jwtService.verifyAsync<DecodedAccessToken>(
        request.accessToken,
        { secret: process.env.JWT_SECRET ?? 'change_me' },
      );

      if (!payload.sub || !payload.email || !payload.role || !payload.jti || !payload.exp) {
        return this.invalidTokenResponse();
      }

      const session = await this.sessionRepository.findActiveByJwtId(payload.jti);
      if (!session || session.accountId !== payload.sub) {
        return this.invalidTokenResponse();
      }

      return {
        valid: true,
        accountId: payload.sub,
        email: payload.email,
        role: payload.role,
        plan: payload.plan ?? 'NONE',
        profileId: payload.profileId ?? '',
        isChildProfile: Boolean(payload.isChildProfile),
        parentalControlEnabled: Boolean(payload.parentalControlEnabled),
        maxAllowedRating: payload.maxAllowedRating ?? 'ALL',
        jwtId: payload.jti,
        expiresAt: payload.exp * 1000,
      };
    } catch {
      return this.invalidTokenResponse();
    }
  }

  async oauthLogin(request: OAuthLoginRequest): Promise<AuthResponse> {
    const provider = request.provider?.toLowerCase();
    if (!OAUTH_PROVIDERS.includes(provider as (typeof OAUTH_PROVIDERS)[number])) {
      throw rpcError(
        AUTH_ERRORS.OAUTH_PROVIDER_NOT_SUPPORTED,
        'Proveedor OAuth no soportado',
      );
    }
    if (!request.oauthId) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Identificador OAuth requerido');
    }

    const email = this.normalizeEmail(request.email);
    if (!email) {
      throw rpcError(
        AUTH_ERRORS.OAUTH_EMAIL_NOT_AVAILABLE,
        'El proveedor OAuth no retorno correo electronico',
      );
    }

    const oauthAccount = await this.accountRepository.findByOAuth(
      provider,
      request.oauthId,
    );
    if (oauthAccount) {
      this.ensureActiveAccount(oauthAccount);
      const defaultProfile = await this.getRequiredDefaultProfile(oauthAccount.id);
      return this.issueAuthResponse(oauthAccount, defaultProfile, {
        ipAddress: request.ipAddress,
        userAgent: request.userAgent,
      });
    }

    const emailAccount = await this.accountRepository.findByEmail(email);
    if (emailAccount) {
      throw rpcError(
        AUTH_ERRORS.FORBIDDEN,
        'El correo ya esta asociado a otra cuenta',
        status.PERMISSION_DENIED,
      );
    }

    const { account, defaultProfile } =
      await this.accountRepository.createWithDefaultProfile({
        email,
        passwordHash: null,
        name: request.name || DEFAULT_PROFILE_NAME,
        emailVerified: request.emailVerified,
        oauthProvider: provider,
        oauthId: request.oauthId,
      });

    return this.issueAuthResponse(account, defaultProfile, {
      ipAddress: request.ipAddress,
      userAgent: request.userAgent,
    });
  }

  private async issueAuthResponse(
    account: Account,
    defaultProfile: Profile,
    metadata: { ipAddress?: string; userAgent?: string; deviceInfo?: string } = {},
  ): Promise<AuthResponse> {
    const jwtId = createJwtId();
    const refreshToken = createRefreshToken();
    const refreshTokenExpiresAt = getRefreshTokenExpiresAt();
    const accessToken = await this.jwtService.signAsync({
      sub: account.id,
      email: account.email,
      role: account.role,
      plan: 'NONE',
      profileId: defaultProfile.id,
      isChildProfile: defaultProfile.isChild,
      parentalControlEnabled: defaultProfile.parentalControlEnabled,
      maxAllowedRating: defaultProfile.maxAllowedRating,
      jti: jwtId,
    } satisfies AccessTokenPayload);
    const decoded = this.jwtService.decode(accessToken) as DecodedAccessToken | null;

    await this.sessionRepository.create({
      accountId: account.id,
      jwtId,
      refreshTokenHash: hashRefreshToken(refreshToken),
      expiresAt: refreshTokenExpiresAt,
      ipAddress: metadata.ipAddress,
      userAgent: metadata.userAgent,
      deviceInfo: metadata.deviceInfo,
    });

    return {
      account: this.mapAccount(account),
      defaultProfile: this.mapProfile(defaultProfile),
      accessToken,
      refreshToken,
      accessTokenExpiresAt: decoded?.exp ? decoded.exp * 1000 : Date.now(),
      refreshTokenExpiresAt: toUnixMillis(refreshTokenExpiresAt),
    };
  }

  private async getRequiredDefaultProfile(accountId: string): Promise<Profile> {
    const defaultProfile = await this.accountRepository.findDefaultProfile(accountId);
    if (!defaultProfile) {
      throw rpcError(
        AUTH_ERRORS.INTERNAL_ERROR,
        'La cuenta no tiene perfil default',
        status.INTERNAL,
      );
    }
    return defaultProfile;
  }

  private ensureActiveAccount(account: Account): void {
    if (account.status !== AccountStatus.ACTIVE) {
      throw rpcError(
        AUTH_ERRORS.ACCOUNT_DISABLED,
        'La cuenta no esta activa',
        status.PERMISSION_DENIED,
      );
    }
  }

  private validateRegisterRequest(request: RegisterRequest, email: string): void {
    if (!request.name?.trim()) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Nombre requerido');
    }
    if (!email || !this.isValidEmail(email)) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Correo electronico invalido');
    }
    if (!request.password || request.password.length < 8) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'La contrasena debe tener al menos 8 caracteres',
      );
    }
  }

  private normalizeEmail(email?: string): string {
    return email?.trim().toLowerCase() ?? '';
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  private invalidCredentials() {
    return rpcError(
      AUTH_ERRORS.INVALID_CREDENTIALS,
      'Credenciales incorrectas',
      status.UNAUTHENTICATED,
    );
  }

  private invalidTokenResponse(): ValidateTokenResponse {
    return {
      valid: false,
      accountId: '',
      email: '',
      role: '',
      plan: '',
      profileId: '',
      isChildProfile: false,
      parentalControlEnabled: false,
      maxAllowedRating: '',
      jwtId: '',
      expiresAt: 0,
    };
  }

  private mapAccount(account: Account) {
    return {
      id: account.id,
      email: account.email,
      role: account.role,
      status: account.status,
      emailVerified: account.emailVerified,
      createdAt: account.createdAt.toISOString(),
    };
  }

  private mapProfile(profile: Profile) {
    return {
      id: profile.id,
      accountId: profile.accountId,
      name: profile.name,
      avatarUrl: profile.avatarUrl ?? '',
      isDefault: profile.isDefault,
      createdAt: profile.createdAt.toISOString(),
      active: profile.active,
      isChild: profile.isChild,
      parentalControlEnabled: profile.parentalControlEnabled,
      hasParentalPin: Boolean(profile.parentalPinHash),
      maxAllowedRating: profile.maxAllowedRating,
    };
  }

  async updateEmail(request: UpdateEmailRequest): Promise<UpdateCredentialsResponse> {
    const accountId = request.accountId?.trim();
    if (!accountId) throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'account_id requerido');

    const account = await this.accountRepository.findById(accountId);
    if (!account) throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Cuenta no encontrada', status.NOT_FOUND);
    this.ensureActiveAccount(account);

    if (!account.passwordHash) {
      throw rpcError(AUTH_ERRORS.FORBIDDEN, 'Las cuentas OAuth no pueden cambiar el correo aqui');
    }
    const passwordMatches = await bcrypt.compare(request.currentPassword, account.passwordHash);
    if (!passwordMatches) throw this.invalidCredentials();

    const newEmail = this.normalizeEmail(request.newEmail);
    if (!newEmail || !this.isValidEmail(newEmail)) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Correo electronico invalido');
    }
    const existing = await this.accountRepository.findByEmail(newEmail);
    if (existing && existing.id !== accountId) {
      throw rpcError(AUTH_ERRORS.EMAIL_ALREADY_REGISTERED, 'El correo ya esta registrado', status.ALREADY_EXISTS);
    }
    await this.accountRepository.updateEmail(accountId, newEmail);
    return { success: true, message: 'Correo actualizado correctamente' };
  }

  async changePassword(request: ChangePasswordRequest): Promise<UpdateCredentialsResponse> {
    const accountId = request.accountId?.trim();
    if (!accountId) throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'account_id requerido');

    const account = await this.accountRepository.findById(accountId);
    if (!account) throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Cuenta no encontrada', status.NOT_FOUND);
    this.ensureActiveAccount(account);

    if (!account.passwordHash) {
      throw rpcError(AUTH_ERRORS.FORBIDDEN, 'Las cuentas OAuth no pueden cambiar la contrasena aqui');
    }
    const passwordMatches = await bcrypt.compare(request.currentPassword, account.passwordHash);
    if (!passwordMatches) throw this.invalidCredentials();

    if (!request.newPassword || request.newPassword.length < 8) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'La nueva contrasena debe tener al menos 8 caracteres');
    }
    const newHash = await bcrypt.hash(request.newPassword, 12);
    await this.accountRepository.updatePassword(accountId, newHash);
    return { success: true, message: 'Contrasena actualizada correctamente' };
  }
}
