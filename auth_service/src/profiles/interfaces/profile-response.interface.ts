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

export interface ProfileResponse {
  profile: ProfileDTO;
}

export interface ListProfilesResponse {
  profiles: ProfileDTO[];
}

export interface DeleteProfileResponse {
  success: boolean;
  message: string;
}

export interface ValidateParentalPinResponse {
  valid: boolean;
}

export interface ProfileRestrictionsResponse {
  profileId: string;
  isChild: boolean;
  parentalControlEnabled: boolean;
  hasParentalPin: boolean;
  maxAllowedRating: string;
}
