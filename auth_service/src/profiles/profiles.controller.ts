import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import type {
  ConfigureParentalControlRequest,
  CreateProfileRequest,
  DeleteProfileRequest,
  GetProfileRestrictionsRequest,
  ListProfilesRequest,
  UpdateProfileRequest,
  SelectProfileRequest,
  ValidateParentalPinRequest,
} from './interfaces/profile-grpc.interface';
import { ProfilesService } from './profiles.service';

@Controller()
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @GrpcMethod('ProfileService', 'CreateProfile')
  createProfile(request: CreateProfileRequest) {
    return this.profilesService.createProfile(request);
  }

  @GrpcMethod('ProfileService', 'ListProfiles')
  listProfiles(request: ListProfilesRequest) {
    return this.profilesService.listProfiles(request);
  }

  @GrpcMethod('ProfileService', 'UpdateProfile')
  updateProfile(request: UpdateProfileRequest) {
    return this.profilesService.updateProfile(request);
  }

  @GrpcMethod('ProfileService', 'DeleteProfile')
  deleteProfile(request: DeleteProfileRequest) {
    return this.profilesService.deleteProfile(request);
  }

  @GrpcMethod('ProfileService', 'SelectProfile')
  selectProfile(request: SelectProfileRequest) {
    return this.profilesService.selectProfile(request);
  }

  @GrpcMethod('ProfileService', 'ConfigureParentalControl')
  configureParentalControl(request: ConfigureParentalControlRequest) {
    return this.profilesService.configureParentalControl(request);
  }

  @GrpcMethod('ProfileService', 'ValidateParentalPin')
  validateParentalPin(request: ValidateParentalPinRequest) {
    return this.profilesService.validateParentalPin(request);
  }

  @GrpcMethod('ProfileService', 'GetProfileRestrictions')
  getProfileRestrictions(request: GetProfileRestrictionsRequest) {
    return this.profilesService.getProfileRestrictions(request);
  }
}
