import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { AccountStatus } from '../database/entities';
import { AuthService } from './auth.service';

const account = {
  id: 'account-1',
  email: 'user@example.com',
  passwordHash: null as string | null,
  status: AccountStatus.ACTIVE,
  emailVerified: false,
  oauthProvider: null,
  oauthId: null,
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
  createdAt: new Date('2026-06-01T00:00:00.000Z'),
  deletedAt: null,
  account,
};

describe('AuthService', () => {
  let service: AuthService;
  let accountRepository: {
    findByEmail: jest.Mock;
    findByOAuth: jest.Mock;
    createWithDefaultProfile: jest.Mock;
    findDefaultProfile: jest.Mock;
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
      findByOAuth: jest.fn(),
      createWithDefaultProfile: jest.fn(),
      findDefaultProfile: jest.fn(),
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

  it('registers a user with hashed password, default profile and session', async () => {
    accountRepository.findByEmail.mockResolvedValue(null);
    accountRepository.createWithDefaultProfile.mockResolvedValue({
      account,
      defaultProfile,
    });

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
    await expect(bcrypt.compare('password123', input.passwordHash)).resolves.toBe(
      true,
    );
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
      service.register({
        name: 'User',
        email: 'user@example.com',
        password: 'password123',
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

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

  it('rejects invalid login credentials with generic error', async () => {
    accountRepository.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: 'bad' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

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

  it('logout revokes an active session when refresh token exists', async () => {
    sessionRepository.findActiveByRefreshTokenHash.mockResolvedValue({
      id: 'session-1',
    });

    const response = await service.logout({ refreshToken: 'refresh-token' });

    expect(sessionRepository.revoke).toHaveBeenCalledWith({ id: 'session-1' });
    expect(response.success).toBe(true);
  });

  it('validates a JWT only when the session is active', async () => {
    jwtService.verifyAsync.mockResolvedValue({
      sub: account.id,
      email: account.email,
      jti: 'jwt-id',
      exp: 1800000000,
    });
    sessionRepository.findActiveByJwtId.mockResolvedValue({
      accountId: account.id,
    });

    const response = await service.validateToken({ accessToken: 'access-token' });

    expect(response.valid).toBe(true);
    expect(response.accountId).toBe(account.id);
  });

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
});
