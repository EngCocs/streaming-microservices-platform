export interface AccountDTO {
  id: string;
  email: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface ProfileDTO {
  id: string;
  accountId: string;
  name: string;
  avatarUrl: string;
  isDefault: boolean;
  createdAt: string;
  active: boolean;
  isChild: boolean;
  parentalControlEnabled: boolean;
  hasParentalPin: boolean;
  maxAllowedRating: string;
}

export interface AuthResponse {
  account: AccountDTO;
  defaultProfile: ProfileDTO;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt: number;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface ValidateTokenResponse {
  valid: boolean;
  accountId: string;
  email: string;
  role: string;
  plan: string;
  profileId: string;
  isChildProfile: boolean;
  parentalControlEnabled: boolean;
  maxAllowedRating: string;
  jwtId: string;
  expiresAt: number;
}
