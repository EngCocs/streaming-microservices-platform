import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { AccountRole, AccountStatus } from '../database/entities';
import { AuthService } from './auth.service';

const account = {
  id: 'account-1',
  email: 'user@example.com',
  passwordHash: null as string | null,
  role: AccountRole.USER,
  status: AccountStatus.ACTIVE,
  emailVerified: false,
  oauthProvider: null as string | null,
  oauthId: null as string | null,
  createdAt: new Date('2026-06-01T00:00:00.000Z'),
  updatedAt: new Date('2026-06-01T00:00:00.000Z'),
  profiles: [],
  sessions: [],
  credentialAudits: [],
};

const defaultProfile = {
  id: 'profile-1',
  accountId: 'account-1',
  name: 'Principal',
  nameNormalized: 'principal',
  avatarUrl: null,
  isDefault: true,
  active: true,
  isChild: false,
  parentalControlEnabled: false,
  parentalPinHash: null,
  maxAllowedRating: 'ALL',
  createdAt: new Date('2026-06-01T00:00:00.000Z'),
  deletedAt: null,
  account,
};

describe('AuthService', () => {
  let service: AuthService;
  let accountRepository: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    findByOAuth: jest.Mock;
    createWithDefaultProfile: jest.Mock;
    findDefaultProfile: jest.Mock;
    updateEmail: jest.Mock;
    updatePassword: jest.Mock;
    findAllEmails: jest.Mock;
  };
  let sessionRepository: {
    create: jest.Mock;
    findActiveByRefreshTokenHash: jest.Mock;
    findActiveByJwtId: jest.Mock;
    revoke: jest.Mock;
  };
  let jwtService: {
    signAsync: jest.Mock;
    decode: jest.Mock;
    verifyAsync: jest.Mock;
  };

  beforeEach(() => {
    accountRepository = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      findByOAuth: jest.fn(),
      createWithDefaultProfile: jest.fn(),
      findDefaultProfile: jest.fn(),
      updateEmail: jest.fn(),
      updatePassword: jest.fn(),
      findAllEmails: jest.fn(),
    };
    sessionRepository = {
      create: jest.fn(),
      findActiveByRefreshTokenHash: jest.fn(),
      findActiveByJwtId: jest.fn(),
      revoke: jest.fn(),
    };
    jwtService = {
      signAsync: jest.fn().mockResolvedValue('access-token'),
      decode: jest.fn().mockReturnValue({ exp: 1800000000 }),
      verifyAsync: jest.fn(),
    };

    service = new AuthService(
      accountRepository as never,
      sessionRepository as never,
      jwtService as never,
    );
  });

  // ──────────────────────────────── register ────────────────────────────────

  it('registers a user with hashed password, default profile and session', async () => {
    accountRepository.findByEmail.mockResolvedValue(null);
    accountRepository.createWithDefaultProfile.mockResolvedValue({ account, defaultProfile });

    const response = await service.register({
      name: 'User',
      email: 'USER@example.com',
      password: 'password123',
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    });

    expect(accountRepository.createWithDefaultProfile).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'user@example.com' }),
    );
    const input = accountRepository.createWithDefaultProfile.mock.calls[0][0];
    await expect(bcrypt.compare('password123', input.passwordHash)).resolves.toBe(true);
    expect(sessionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: account.id, jwtId: expect.any(String) }),
    );
    expect(response.account.email).toBe(account.email);
    expect(response.defaultProfile.name).toBe(defaultProfile.name);
    expect(response.accessToken).toBe('access-token');
  });

  it('rejects duplicate email registration', async () => {
    accountRepository.findByEmail.mockResolvedValue(account);

    await expect(
      service.register({ name: 'User', email: 'user@example.com', password: 'password123' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects register with missing name', async () => {
    await expect(
      service.register({ name: '', email: 'user@example.com', password: 'password123' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects register with invalid email format', async () => {
    await expect(
      service.register({ name: 'User', email: 'not-an-email', password: 'password123' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects register with password shorter than 8 characters', async () => {
    await expect(
      service.register({ name: 'User', email: 'user@example.com', password: 'short' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── login ──────────────────────────────────

  it('logs in with valid credentials', async () => {
    const passwordHash = await bcrypt.hash('password123', 12);
    accountRepository.findByEmail.mockResolvedValue({ ...account, passwordHash });
    accountRepository.findDefaultProfile.mockResolvedValue(defaultProfile);

    const response = await service.login({
      email: 'user@example.com',
      password: 'password123',
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
      deviceInfo: 'unit-test',
    });

    expect(response.accessToken).toBe('access-token');
    expect(sessionRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ deviceInfo: 'unit-test' }),
    );
  });

  it('rejects login for unknown email', async () => {
    accountRepository.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'bad' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects login with wrong password', async () => {
    const passwordHash = await bcrypt.hash('correct-password', 12);
    accountRepository.findByEmail.mockResolvedValue({ ...account, passwordHash });

    await expect(
      service.login({ email: 'user@example.com', password: 'wrong-password' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects login for disabled account', async () => {
    const passwordHash = await bcrypt.hash('password123', 12);
    accountRepository.findByEmail.mockResolvedValue({
      ...account,
      passwordHash,
      status: AccountStatus.SUSPENDED,
    });

    await expect(
      service.login({ email: 'user@example.com', password: 'password123' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects login when email is missing', async () => {
    await expect(
      service.login({ email: '', password: 'password123' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── logout ─────────────────────────────────

  it('logout revokes an active session when refresh token exists', async () => {
    sessionRepository.findActiveByRefreshTokenHash.mockResolvedValue({ id: 'session-1' });

    const response = await service.logout({ refreshToken: 'refresh-token' });

    expect(sessionRepository.revoke).toHaveBeenCalledWith({ id: 'session-1' });
    expect(response.success).toBe(true);
  });

  it('logout succeeds silently when no session matches the token', async () => {
    sessionRepository.findActiveByRefreshTokenHash.mockResolvedValue(null);

    const response = await service.logout({ refreshToken: 'unknown-token' });

    expect(sessionRepository.revoke).not.toHaveBeenCalled();
    expect(response.success).toBe(true);
  });

  it('rejects logout when refresh token is missing', async () => {
    await expect(service.logout({ refreshToken: '' })).rejects.toBeInstanceOf(RpcException);
  });

  // ─────────────────────────────── refreshToken ────────────────────────────

  it('refreshes tokens by revoking the previous session', async () => {
    sessionRepository.findActiveByRefreshTokenHash.mockResolvedValue({
      id: 'session-1',
      accountId: account.id,
      jwtId: 'old-jwt',
      refreshTokenHash: 'hash',
      expiresAt: new Date(Date.now() + 1000),
      revokedAt: null,
      account,
    });
    accountRepository.findDefaultProfile.mockResolvedValue(defaultProfile);

    const response = await service.refreshToken({
      refreshToken: 'refresh-token',
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    });

    expect(sessionRepository.revoke).toHaveBeenCalled();
    expect(sessionRepository.create).toHaveBeenCalled();
    expect(response.accessToken).toBe('access-token');
  });

  it('rejects refreshToken when token is missing', async () => {
    await expect(
      service.refreshToken({ refreshToken: '' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects refreshToken when session is not found', async () => {
    sessionRepository.findActiveByRefreshTokenHash.mockResolvedValue(null);

    await expect(
      service.refreshToken({ refreshToken: 'invalid-token' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects refreshToken when session has expired', async () => {
    sessionRepository.findActiveByRefreshTokenHash.mockResolvedValue({
      id: 'session-1',
      accountId: account.id,
      expiresAt: new Date(Date.now() - 1000),
      revokedAt: null,
      account,
    });

    await expect(
      service.refreshToken({ refreshToken: 'expired-token' }),
    ).rejects.toBeInstanceOf(RpcException);
    expect(sessionRepository.revoke).toHaveBeenCalled();
  });

  // ─────────────────────────────── validateToken ───────────────────────────

  it('validates a JWT only when the session is active', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: account.id,
      email: account.email,
      role: 'user',
      jti: 'jwt-id',
      exp: 1800000000,
    });
    sessionRepository.findActiveByJwtId.mockResolvedValue({ accountId: account.id });

    const response = await service.validateToken({ accessToken: 'access-token' });

    expect(response.valid).toBe(true);
    expect(response.accountId).toBe(account.id);
  });

  it('returns invalid when access token is empty', async () => {
    const response = await service.validateToken({ accessToken: '' });
    expect(response.valid).toBe(false);
  });

  it('returns invalid when JWT verification throws', async () => {
    jwtService.verifyAsync.mockRejectedValue(new Error('jwt expired'));

    const response = await service.validateToken({ accessToken: 'bad-token' });

    expect(response.valid).toBe(false);
    expect(response.accountId).toBe('');
  });

  it('returns invalid when session accountId does not match token sub', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: 'account-1',
      email: 'user@example.com',
      role: 'user',
      jti: 'jwt-id',
      exp: 1800000000,
    });
    sessionRepository.findActiveByJwtId.mockResolvedValue({ accountId: 'different-account' });

    const response = await service.validateToken({ accessToken: 'token' });

    expect(response.valid).toBe(false);
  });

  it('returns invalid when session is not found', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: account.id,
      email: account.email,
      role: 'user',
      jti: 'jwt-id',
      exp: 1800000000,
    });
    sessionRepository.findActiveByJwtId.mockResolvedValue(null);

    const response = await service.validateToken({ accessToken: 'token' });

    expect(response.valid).toBe(false);
  });

  // ──────────────────────────────── oauthLogin ─────────────────────────────

  it('rejects github oauth because only google is supported', async () => {
    await expect(
      service.oauthLogin({
        provider: 'github',
        oauthId: 'github-user',
        email: 'user@example.com',
        name: 'User',
        emailVerified: true,
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects oauth when oauthId is missing', async () => {
    await expect(
      service.oauthLogin({ provider: 'google', oauthId: '', email: 'user@example.com' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects oauth when email is missing', async () => {
    await expect(
      service.oauthLogin({ provider: 'google', oauthId: 'google-123', email: '' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('logs in existing oauth account', async () => {
    accountRepository.findByOAuth.mockResolvedValue(account);
    accountRepository.findDefaultProfile.mockResolvedValue(defaultProfile);

    const response = await service.oauthLogin({
      provider: 'google',
      oauthId: 'google-123',
      email: 'user@example.com',
      name: 'User',
      emailVerified: true,
    });

    expect(response.accessToken).toBe('access-token');
    expect(accountRepository.createWithDefaultProfile).not.toHaveBeenCalled();
  });

  it('rejects oauth when email is already linked to a password account', async () => {
    accountRepository.findByOAuth.mockResolvedValue(null);
    accountRepository.findByEmail.mockResolvedValue(account);

    await expect(
      service.oauthLogin({
        provider: 'google',
        oauthId: 'google-999',
        email: 'user@example.com',
        emailVerified: true,
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('creates new account for first-time google oauth', async () => {
    accountRepository.findByOAuth.mockResolvedValue(null);
    accountRepository.findByEmail.mockResolvedValue(null);
    accountRepository.createWithDefaultProfile.mockResolvedValue({ account, defaultProfile });

    const response = await service.oauthLogin({
      provider: 'google',
      oauthId: 'google-new',
      email: 'new@example.com',
      name: 'New User',
      emailVerified: true,
    });

    expect(accountRepository.createWithDefaultProfile).toHaveBeenCalled();
    expect(response.accessToken).toBe('access-token');
  });

  // ──────────────────────────────── updateEmail ────────────────────────────

  it('updates email successfully', async () => {
    const passwordHash = await bcrypt.hash('password123', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });
    accountRepository.findByEmail.mockResolvedValue(null);
    accountRepository.updateEmail.mockResolvedValue(undefined);

    const response = await service.updateEmail({
      accountId: 'account-1',
      currentPassword: 'password123',
      newEmail: 'new@example.com',
    });

    expect(accountRepository.updateEmail).toHaveBeenCalledWith('account-1', 'new@example.com');
    expect(response.success).toBe(true);
  });

  it('rejects updateEmail when accountId is missing', async () => {
    await expect(
      service.updateEmail({ accountId: '', currentPassword: 'pass', newEmail: 'a@b.com' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects updateEmail for OAuth account (no passwordHash)', async () => {
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash: null });

    await expect(
      service.updateEmail({ accountId: 'account-1', currentPassword: 'pass', newEmail: 'a@b.com' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects updateEmail when current password is wrong', async () => {
    const passwordHash = await bcrypt.hash('correct', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });

    await expect(
      service.updateEmail({ accountId: 'account-1', currentPassword: 'wrong', newEmail: 'a@b.com' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects updateEmail when new email format is invalid', async () => {
    const passwordHash = await bcrypt.hash('password123', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });

    await expect(
      service.updateEmail({ accountId: 'account-1', currentPassword: 'password123', newEmail: 'not-an-email' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects updateEmail when new email is already taken by another account', async () => {
    const passwordHash = await bcrypt.hash('password123', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });
    accountRepository.findByEmail.mockResolvedValue({ ...account, id: 'other-account' });

    await expect(
      service.updateEmail({ accountId: 'account-1', currentPassword: 'password123', newEmail: 'taken@example.com' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── changePassword ─────────────────────────

  it('changes password successfully', async () => {
    const passwordHash = await bcrypt.hash('oldPassword1', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });
    accountRepository.updatePassword.mockResolvedValue(undefined);

    const response = await service.changePassword({
      accountId: 'account-1',
      currentPassword: 'oldPassword1',
      newPassword: 'newPassword1',
    });

    expect(accountRepository.updatePassword).toHaveBeenCalledWith('account-1', expect.any(String));
    expect(response.success).toBe(true);
  });

  it('rejects changePassword when accountId is missing', async () => {
    await expect(
      service.changePassword({ accountId: '', currentPassword: 'old', newPassword: 'newPassword1' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects changePassword for OAuth account', async () => {
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash: null });

    await expect(
      service.changePassword({ accountId: 'account-1', currentPassword: 'old', newPassword: 'newPassword1' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects changePassword when current password is wrong', async () => {
    const passwordHash = await bcrypt.hash('correct', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });

    await expect(
      service.changePassword({ accountId: 'account-1', currentPassword: 'wrong', newPassword: 'newPassword1' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects changePassword when new password is shorter than 8 characters', async () => {
    const passwordHash = await bcrypt.hash('password123', 12);
    accountRepository.findById.mockResolvedValue({ ...account, passwordHash });

    await expect(
      service.changePassword({ accountId: 'account-1', currentPassword: 'password123', newPassword: 'short' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects changePassword when account is not found', async () => {
    accountRepository.findById.mockResolvedValue(null);

    await expect(
      service.changePassword({ accountId: 'account-1', currentPassword: 'pass', newPassword: 'newPassword1' }),
    ).rejects.toBeInstanceOf(RpcException);
  });
});
