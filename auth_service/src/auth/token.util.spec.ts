import {
  createJwtId,
  createRefreshToken,
  getRefreshTokenExpiresAt,
  hashRefreshToken,
  toUnixMillis,
} from './token.util';

describe('token.util', () => {
  describe('createJwtId', () => {
    it('returns a non-empty string', () => {
      expect(typeof createJwtId()).toBe('string');
      expect(createJwtId().length).toBeGreaterThan(0);
    });

    it('returns unique values on each call', () => {
      expect(createJwtId()).not.toBe(createJwtId());
    });

    it('returns a valid UUID format', () => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
      expect(createJwtId()).toMatch(uuidRegex);
    });
  });

  describe('createRefreshToken', () => {
    it('returns a non-empty base64url string', () => {
      const token = createRefreshToken();
      expect(typeof token).toBe('string');
      expect(token.length).toBeGreaterThan(0);
    });

    it('returns unique tokens on each call', () => {
      expect(createRefreshToken()).not.toBe(createRefreshToken());
    });

    it('does not contain base64 padding characters (+, /, =)', () => {
      const token = createRefreshToken();
      expect(token).not.toMatch(/[+/=]/);
    });
  });

  describe('hashRefreshToken', () => {
    it('returns a 64-character hex string (SHA-256)', () => {
      const hash = hashRefreshToken('some-token');
      expect(hash).toHaveLength(64);
      expect(hash).toMatch(/^[0-9a-f]{64}$/);
    });

    it('produces the same hash for the same input', () => {
      expect(hashRefreshToken('abc')).toBe(hashRefreshToken('abc'));
    });

    it('produces different hashes for different inputs', () => {
      expect(hashRefreshToken('token-a')).not.toBe(hashRefreshToken('token-b'));
    });
  });

  describe('getRefreshTokenExpiresAt', () => {
    it('returns a Date in the future', () => {
      const expiresAt = getRefreshTokenExpiresAt();
      expect(expiresAt).toBeInstanceOf(Date);
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    it('returns a date at least 1 day ahead', () => {
      const oneDayAhead = Date.now() + 24 * 60 * 60 * 1000;
      expect(getRefreshTokenExpiresAt().getTime()).toBeGreaterThanOrEqual(oneDayAhead);
    });
  });

  describe('toUnixMillis', () => {
    it('converts a Date to its Unix milliseconds value', () => {
      const date = new Date('2026-06-01T00:00:00.000Z');
      expect(toUnixMillis(date)).toBe(date.getTime());
    });

    it('returns a number', () => {
      expect(typeof toUnixMillis(new Date())).toBe('number');
    });
  });
});
