import { AUTH_ERRORS } from './errors';

describe('AUTH_ERRORS', () => {
  it('defines stable error codes required by the auth contract', () => {
    expect(AUTH_ERRORS.EMAIL_ALREADY_REGISTERED).toBe('EMAIL_ALREADY_REGISTERED');
    expect(AUTH_ERRORS.INVALID_CREDENTIALS).toBe('INVALID_CREDENTIALS');
    expect(AUTH_ERRORS.PROFILE_LIMIT_REACHED).toBe('PROFILE_LIMIT_REACHED');
  });
});
