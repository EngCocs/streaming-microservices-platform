import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { of } from 'rxjs';
import { AdminGuard, JwtAuthGuard } from './auth.guard';

function makeContext(overrides: Record<string, unknown> = {}): ExecutionContext {
  const request = {
    headers: {},
    user: undefined,
    accessToken: undefined,
    ...overrides,
  };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

// ──────────────────────────────── AdminGuard ──────────────────────────────────

describe('AdminGuard', () => {
  let guard: AdminGuard;

  beforeEach(() => {
    guard = new AdminGuard();
  });

  it('allows request when user role is admin', () => {
    const ctx = makeContext({ user: { role: 'admin' } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws ForbiddenException when role is user', () => {
    const ctx = makeContext({ user: { role: 'user' } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when user is undefined', () => {
    const ctx = makeContext({ user: undefined });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException when role is missing', () => {
    const ctx = makeContext({ user: {} });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});

// ──────────────────────────────── JwtAuthGuard ───────────────────────────────

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let authClient: { getService: jest.Mock };
  let validateToken: jest.Mock;

  beforeEach(() => {
    validateToken = jest.fn();
    const authService = { validateToken };
    authClient = { getService: jest.fn().mockReturnValue(authService) };

    guard = new JwtAuthGuard(authClient as never);
    guard.onModuleInit();
  });

  it('throws UnauthorizedException when Authorization header is missing', async () => {
    const ctx = makeContext({ headers: {} });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('throws UnauthorizedException when header does not start with Bearer', async () => {
    const ctx = makeContext({ headers: { authorization: 'Basic abc123' } });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('throws UnauthorizedException when token is invalid', async () => {
    validateToken.mockReturnValue(of({ valid: false, accountId: '', email: '', role: '', jwtId: '', expiresAt: 0 }));
    const ctx = makeContext({ headers: { authorization: 'Bearer bad-token' } });
    await expect(guard.canActivate(ctx)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns true and sets request.user when token is valid', async () => {
    const validationResult = {
      valid: true,
      accountId: 'account-1',
      email: 'user@example.com',
      role: 'user',
      jwtId: 'jwt-1',
      expiresAt: Date.now() + 3600000,
    };
    validateToken.mockReturnValue(of(validationResult));

    const request: any = { headers: { authorization: 'Bearer valid-token' }, user: undefined };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    const result = await guard.canActivate(ctx);

    expect(result).toBe(true);
    expect(request.user).toEqual(validationResult);
    expect(request.accessToken).toBe('valid-token');
  });

  it('sets request.user.role so AdminGuard can read it downstream', async () => {
    const validationResult = {
      valid: true,
      accountId: 'account-1',
      email: 'admin@example.com',
      role: 'admin',
      jwtId: 'jwt-2',
      expiresAt: Date.now() + 3600000,
    };
    validateToken.mockReturnValue(of(validationResult));

    const request: any = { headers: { authorization: 'Bearer admin-token' }, user: undefined };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;

    await guard.canActivate(ctx);

    expect(request.user.role).toBe('admin');
  });
});
