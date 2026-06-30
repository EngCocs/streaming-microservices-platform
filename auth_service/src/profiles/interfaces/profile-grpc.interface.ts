export interface CreateProfileRequest {
  accountId: string;
  name: string;
  avatarUrl?: string;
  isChild?: boolean;
  parentalPin?: string;
  maxAllowedRating?: string;
}

export interface ListProfilesRequest {
  accountId: string;
}

export interface UpdateProfileRequest {
  accountId: string;
  profileId: string;
  name: string;
  avatarUrl?: string;
}

export interface DeleteProfileRequest {
  accountId: string;
  profileId: string;
}

export interface SelectProfileRequest {
  accountId: string;
  profileId: string;
}

export interface ConfigureParentalControlRequest {
  accountId: string;
  profileId: string;
  isChild?: boolean;
  parentalControlEnabled?: boolean;
  parentalPin?: string;
  maxAllowedRating?: string;
}

export interface ValidateParentalPinRequest {
  accountId: string;
  profileId: string;
  parentalPin: string;
}

export interface GetProfileRestrictionsRequest {
  accountId: string;
  profileId: string;
}
