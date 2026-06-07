export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  ipAddress?: string;
  userAgent?: string;
  deviceInfo?: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface ValidateTokenRequest {
  accessToken: string;
}

export interface OAuthLoginRequest {
  provider: string;
  oauthId: string;
  email: string;
  name: string;
  emailVerified: boolean;
  ipAddress?: string;
  userAgent?: string;
}
