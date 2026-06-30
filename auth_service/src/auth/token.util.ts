import { createHash, randomBytes, randomUUID } from 'crypto';
import { REFRESH_TOKEN_BYTES, REFRESH_TOKEN_EXPIRES_IN_DAYS } from './auth.constants';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: string;
  plan: string;
  profileId: string;
  isChildProfile: boolean;
  parentalControlEnabled: boolean;
  maxAllowedRating: string;
  jti: string;
}

export function createJwtId(): string {
  return randomUUID();
}

export function createRefreshToken(): string {
  return randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
}

export function hashRefreshToken(refreshToken: string): string {
  return createHash('sha256').update(refreshToken).digest('hex');
}

export function getRefreshTokenExpiresAt(): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRES_IN_DAYS);
  return expiresAt;
}

export function toUnixMillis(date: Date): number {
  return date.getTime();
}
