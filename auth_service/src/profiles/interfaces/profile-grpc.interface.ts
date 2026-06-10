export interface CreateProfileRequest {
  accountId: string;
  name: string;
  avatarUrl?: string;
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
