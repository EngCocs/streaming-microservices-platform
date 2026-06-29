import { Body, Controller, Delete, ForbiddenException, Get, Inject, Param, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiCookieAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { AUTH_CLIENT, NOTIFICATION_CLIENT } from '../grpc/grpc-clients.module';

interface AuthGrpcService {
  register(request: any): Observable<any>;
  login(request: any): Observable<any>;
  logout(request: any): Observable<any>;
  refreshToken(request: any): Observable<any>;
  oAuthLogin?: (request: any) => Observable<any>;
  OAuthLogin?: (request: any) => Observable<any>;
  updateEmail(request: any): Observable<any>;
  changePassword(request: any): Observable<any>;
}

interface ProfileGrpcService {
  createProfile(request: any): Observable<any>;
  listProfiles(request: any): Observable<any>;
  updateProfile(request: any): Observable<any>;
  deleteProfile(request: any): Observable<any>;
  selectProfile(request: any): Observable<any>;
  configureParentalControl(request: any): Observable<any>;
  validateParentalPin(request: any): Observable<any>;
  getProfileRestrictions(request: any): Observable<any>;
}

interface NotificationGrpcService {
  sendRegistrationEmail(request: any): Observable<any>;
}

@Controller()
@ApiTags('Auth')
@ApiBearerAuth('bearer')
export class AuthController {
  private authService: AuthGrpcService;
  private profileService: ProfileGrpcService;
  private notificationService: NotificationGrpcService;

  constructor(
    @Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc,
    @Inject(NOTIFICATION_CLIENT) private readonly notificationClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.authService = this.authClient.getService<AuthGrpcService>('AuthService');
    this.profileService = this.authClient.getService<ProfileGrpcService>('ProfileService');
    this.notificationService = this.notificationClient.getService<NotificationGrpcService>('NotificationService');
  }

  @Post('auth/register')
  @ApiOperation({ summary: 'Registrar cuenta y crear perfil default' })
  @ApiBody({
    schema: {
      example: { name: 'Jhon', email: 'jhon@test.com', password: 'password123' },
    },
  })
  async register(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const result = await callGrpc(this.authService.register({
      ...body,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);

    // Encolar correo de registro en segundo plano (fire-and-forget)
    if (result && result.account) {
      callGrpc(this.notificationService.sendRegistrationEmail({
        userId: result.account.id,
        email: body.email,
        name: body.name ?? body.email,
      })).catch(err => {
        console.error('Error triggering registration email on sign up:', err);
      });
    }

    return result;
  }

  @Post('auth/login')
  @ApiOperation({ summary: 'Iniciar sesion' })
  @ApiBody({
    schema: {
      example: { email: 'jhon@test.com', password: 'password123', deviceInfo: 'Chrome Linux' },
    },
  })
  async login(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const result = await callGrpc(this.authService.login({
      ...body,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
      deviceInfo: body.deviceInfo ?? req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
    return result;
  }

  @Post('auth/oauth')
  @ApiOperation({ summary: 'Iniciar sesion con OAuth' })
  @ApiBody({
    schema: {
      example: {
        provider: 'google',
        oauthId: 'google-user-id',
        email: 'jhon@test.com',
        name: 'Jhon',
        emailVerified: true,
      },
    },
  })
  async oauth(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const oauthLogin = this.authService.oAuthLogin ?? this.authService.OAuthLogin;
    if (!oauthLogin) {
      throw new Error('OAuthLogin gRPC method is not available');
    }

    const result = await callGrpc<any>(oauthLogin.call(this.authService, {
      ...body,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
    return result;
  }

  @Post('auth/refresh')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Renovar access token usando refresh token' })
  @ApiBody({
    required: false,
    schema: { example: { refreshToken: 'opcional-si-viene-en-cookie' } },
  })
  async refresh(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const refreshToken = body?.refreshToken ?? this.refreshTokenFromCookies(req);
    const result = await callGrpc(this.authService.refreshToken({
      refreshToken,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'] ?? '',
    }));
    this.setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
    return result;
  }

  @Post('auth/logout')
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Cerrar sesion y revocar refresh token' })
  @ApiBody({
    required: false,
    schema: { example: { refreshToken: 'opcional-si-viene-en-cookie' } },
  })
  async logout(@Body() body: any, @Req() req: any, @Res({ passthrough: true }) res: Response) {
    const refreshToken = body?.refreshToken ?? this.refreshTokenFromCookies(req);
    const result = await callGrpc(this.authService.logout({ refreshToken }));
    res.clearCookie(this.cookieName());
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Get('profiles')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar perfiles de la cuenta autenticada' })
  listProfiles(@Req() req: any) {
    return callGrpc(this.profileService.listProfiles({ accountId: req.user.accountId }));
  }

  @UseGuards(JwtAuthGuard)
  @Post('profiles')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Crear perfil' })
  @ApiBody({ schema: { example: { name: 'Kids', avatarUrl: 'https://example.com/avatar.png', isChild: true, parentalPin: '1234', maxAllowedRating: 'PG13' } } })
  async createProfile(@Body() body: any, @Req() req: any) {
    await this.ensureActiveProfileCanManageProfiles(req);
    return callGrpc(this.profileService.createProfile({ ...body, accountId: req.user.accountId }));
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profiles/:profileId')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Actualizar perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  @ApiBody({ schema: { example: { name: 'Principal', avatarUrl: 'https://example.com/avatar.png' } } })
  async updateProfile(@Param('profileId') profileId: string, @Body() body: any, @Req() req: any) {
    await this.ensureActiveProfileCanManageProfiles(req);
    return callGrpc(this.profileService.updateProfile({ ...body, accountId: req.user.accountId, profileId }));
  }

  @UseGuards(JwtAuthGuard)
  @Delete('profiles/:profileId')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Eliminar perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  async deleteProfile(@Param('profileId') profileId: string, @Req() req: any) {
    await this.ensureActiveProfileCanManageProfiles(req);
    return callGrpc(this.profileService.deleteProfile({ accountId: req.user.accountId, profileId }));
  }

  @UseGuards(JwtAuthGuard)
  @Post('profiles/:profileId/select')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Seleccionar perfil activo' })
  @ApiParam({ name: 'profileId', example: '1' })
  async selectProfile(@Param('profileId') profileId: string, @Body() body: any, @Req() req: any) {
    await this.ensureProfileSwitchAllowed(req, profileId, body?.parentalPin ?? body?.pin);
    return callGrpc(this.profileService.selectProfile({ accountId: req.user.accountId, profileId }));
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profiles/:profileId/parental-control')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Configurar control parental de un perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  @ApiBody({ schema: { example: { isChild: true, parentalControlEnabled: true, parentalPin: '1234', maxAllowedRating: 'PG13' } } })
  async configureParentalControl(@Param('profileId') profileId: string, @Body() body: any, @Req() req: any) {
    await this.ensureActiveProfileCanManageProfiles(req);
    return callGrpc(this.profileService.configureParentalControl({
      ...body,
      accountId: req.user.accountId,
      profileId,
    }));
  }

  @UseGuards(JwtAuthGuard)
  @Post('profiles/:profileId/parental-pin/validate')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Validar PIN parental de un perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  @ApiBody({ schema: { example: { parentalPin: '1234' } } })
  validateParentalPin(@Param('profileId') profileId: string, @Body() body: any, @Req() req: any) {
    return callGrpc(this.profileService.validateParentalPin({
      accountId: req.user.accountId,
      profileId,
      parentalPin: body.parentalPin ?? body.pin ?? '',
    }));
  }

  @UseGuards(JwtAuthGuard)
  @Get('profiles/:profileId/restrictions')
  @ApiTags('Profiles')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Obtener restricciones parentales de un perfil' })
  @ApiParam({ name: 'profileId', example: '1' })
  getProfileRestrictions(@Param('profileId') profileId: string, @Req() req: any) {
    return callGrpc(this.profileService.getProfileRestrictions({ accountId: req.user.accountId, profileId }));
  }

  private async ensureActiveProfileCanManageProfiles(req: any): Promise<void> {
    const activeProfileId = this.activeProfileId(req);
    if (!activeProfileId) return;

    const activeRestrictions = await this.getRestrictions(req, activeProfileId);
    if (activeRestrictions?.isChild ?? activeRestrictions?.is_child) {
      throw new ForbiddenException('An adult profile is required to manage profiles');
    }
  }

  private async ensureProfileSwitchAllowed(req: any, targetProfileId: string, parentalPin?: string): Promise<void> {
    const activeProfileId = this.activeProfileId(req);
    if (!activeProfileId || activeProfileId === String(targetProfileId)) return;

    const [activeRestrictions, targetRestrictions] = await Promise.all([
      this.getRestrictions(req, activeProfileId),
      this.getRestrictions(req, targetProfileId),
    ]);

    const activeIsChild = Boolean(activeRestrictions?.isChild ?? activeRestrictions?.is_child);
    const targetIsChild = Boolean(targetRestrictions?.isChild ?? targetRestrictions?.is_child);

    if (!activeIsChild || targetIsChild) return;

    if (!parentalPin) {
      throw new ForbiddenException('Parental PIN is required to switch from a child profile to an adult profile');
    }

    const validation = await callGrpc(this.profileService.validateParentalPin({
      accountId: req.user.accountId,
      profileId: activeProfileId,
      parentalPin: String(parentalPin),
    }));

    if (!validation?.valid) {
      throw new ForbiddenException('Invalid parental PIN');
    }
  }

  private getRestrictions(req: any, profileId: string): Promise<any> {
    return callGrpc(this.profileService.getProfileRestrictions({
      accountId: req.user.accountId,
      profileId,
    }));
  }

  private activeProfileId(req: any): string | null {
    const value = req.headers['x-profile-id'];
    const profileId = Array.isArray(value) ? value[0] : value;
    return profileId ? String(profileId) : null;
  }

  @UseGuards(JwtAuthGuard)
  @Patch('auth/email')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Actualizar correo electronico' })
  @ApiBody({ schema: { example: { newEmail: 'nuevo@correo.com', currentPassword: 'mi_password' } } })
  updateEmail(@Body() body: any, @Req() req: any) {
    return callGrpc(this.authService.updateEmail({ accountId: req.user.accountId, ...body }));
  }

  @UseGuards(JwtAuthGuard)
  @Patch('auth/password')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Cambiar contrasena' })
  @ApiBody({ schema: { example: { currentPassword: 'old_pass', newPassword: 'new_pass123' } } })
  changePassword(@Body() body: any, @Req() req: any) {
    return callGrpc(this.authService.changePassword({ accountId: req.user.accountId, ...body }));
  }

  private setRefreshCookie(res: Response, refreshToken?: string, refreshTokenExpiresAt?: number | string) {
    if (!refreshToken) return;
    const expiresAt = Number(refreshTokenExpiresAt);
    const expires = Number.isFinite(expiresAt) && expiresAt > Date.now()
      ? new Date(expiresAt)
      : undefined;
    res.cookie(this.cookieName(), refreshToken, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === 'true',
      sameSite: (process.env.COOKIE_SAME_SITE as 'lax' | 'strict' | 'none') ?? 'lax',
      path: '/',
      ...(expires ? { expires, maxAge: Math.max(0, expires.getTime() - Date.now()) } : {}),
    });
  }

  private cookieName() {
    return process.env.COOKIE_NAME ?? 'refresh_token';
  }

  private refreshTokenFromCookies(req: any): string | undefined {
    const cookieName = this.cookieName();
    const parsedCookie = req.cookies?.[cookieName];
    if (parsedCookie) return parsedCookie;

    const rawCookie = req.headers?.cookie;
    if (!rawCookie) return undefined;
    const cookies = String(rawCookie).split(';');
    for (const cookie of cookies) {
      const [name, ...valueParts] = cookie.trim().split('=');
      if (name === cookieName) {
        return decodeURIComponent(valueParts.join('='));
      }
    }
    return undefined;
  }
}
