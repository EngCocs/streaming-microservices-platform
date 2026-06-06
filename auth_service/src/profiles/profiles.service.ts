import { Injectable } from '@nestjs/common';
import { unimplemented } from '../common/rpc-error';
import type {
  CreateProfileRequest,
  DeleteProfileRequest,
  ListProfilesRequest,
  UpdateProfileRequest,
} from './interfaces/profile-grpc.interface';

@Injectable()
export class ProfilesService {
  createProfile(_request: CreateProfileRequest): never {
    throw unimplemented('ProfileService.CreateProfile');
  }

  listProfiles(_request: ListProfilesRequest): never {
    throw unimplemented('ProfileService.ListProfiles');
  }

  updateProfile(_request: UpdateProfileRequest): never {
    throw unimplemented('ProfileService.UpdateProfile');
  }

  deleteProfile(_request: DeleteProfileRequest): never {
    throw unimplemented('ProfileService.DeleteProfile');
  }
}
