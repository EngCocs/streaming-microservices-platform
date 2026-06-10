import { Injectable } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import { AUTH_ERRORS } from '../common/errors';
import { rpcError } from '../common/rpc-error';
import { Profile } from '../database/entities';
import type {
  CreateProfileRequest,
  DeleteProfileRequest,
  ListProfilesRequest,
  UpdateProfileRequest,
  SelectProfileRequest,
} from './interfaces/profile-grpc.interface';
import type {
  DeleteProfileResponse,
  ListProfilesResponse,
  ProfileResponse,
} from './interfaces/profile-response.interface';
import { ProfileRepository } from './repositories/profile.repository';

const MAX_ACTIVE_PROFILES = 5;

@Injectable()
export class ProfilesService {
  constructor(private readonly profileRepository: ProfileRepository) {}

  async createProfile(request: CreateProfileRequest): Promise<ProfileResponse> {
    const accountId = this.requireAccountId(request.accountId);
    const name = this.requireProfileName(request.name);
    const activeCount = await this.profileRepository.countActiveByAccount(accountId);
    if (activeCount >= MAX_ACTIVE_PROFILES) {
      throw rpcError(
        AUTH_ERRORS.PROFILE_LIMIT_REACHED,
        'La cuenta ya tiene el maximo de 5 perfiles',
        status.FAILED_PRECONDITION,
      );
    }

    await this.ensureNameAvailable(accountId, name);
    const profile = await this.profileRepository.create({
      accountId,
      name,
      avatarUrl: this.normalizeNullable(request.avatarUrl),
    });

    return { profile: this.mapProfile(profile) };
  }

  async listProfiles(
    request: ListProfilesRequest,
  ): Promise<ListProfilesResponse> {
    const accountId = this.requireAccountId(request.accountId);
    const profiles = await this.profileRepository.listActiveByAccount(accountId);
    return { profiles: profiles.map((profile) => this.mapProfile(profile)) };
  }

  async updateProfile(request: UpdateProfileRequest): Promise<ProfileResponse> {
    const accountId = this.requireAccountId(request.accountId);
    const profileId = this.requireProfileId(request.profileId);
    const name = this.requireProfileName(request.name);
    const profile = await this.profileRepository.findActiveByIdAndAccount(
      profileId,
      accountId,
    );

    if (!profile) {
      throw this.profileNotFound();
    }

    await this.ensureNameAvailable(accountId, name, profileId);
    const updatedProfile = await this.profileRepository.update({
      profile,
      name,
      avatarUrl: this.normalizeNullable(request.avatarUrl),
    });

    return { profile: this.mapProfile(updatedProfile) };
  }

  async deleteProfile(
    request: DeleteProfileRequest,
  ): Promise<DeleteProfileResponse> {
    const accountId = this.requireAccountId(request.accountId);
    const profileId = this.requireProfileId(request.profileId);
    const profile = await this.profileRepository.findActiveByIdAndAccount(
      profileId,
      accountId,
    );

    if (!profile) {
      throw this.profileNotFound();
    }

    const activeCount = await this.profileRepository.countActiveByAccount(accountId);
    if (activeCount <= 1) {
      throw rpcError(
        AUTH_ERRORS.CANNOT_DELETE_ONLY_PROFILE,
        'Debe existir al menos un perfil en la cuenta',
        status.FAILED_PRECONDITION,
      );
    }

    await this.profileRepository.deleteProfile(profile);
    return { success: true, message: 'Perfil eliminado correctamente' };
  }

  async selectProfile(request: SelectProfileRequest): Promise<ProfileResponse> {
    const accountId = this.requireAccountId(request.accountId);
    const profileId = this.requireProfileId(request.profileId);
    const profile = await this.profileRepository.findActiveByIdAndAccount(
      profileId,
      accountId,
    );
    if (!profile) {
      throw this.profileNotFound();
    }
    return { profile: this.mapProfile(profile) };
  }

  private async ensureNameAvailable(
    accountId: string,
    name: string,
    excludeProfileId?: string,
  ): Promise<void> {
    const existingProfile = await this.profileRepository.findActiveByName(
      accountId,
      this.normalizeProfileName(name),
      excludeProfileId,
    );
    if (existingProfile) {
      throw rpcError(
        AUTH_ERRORS.PROFILE_NAME_ALREADY_EXISTS,
        'Ya existe un perfil con ese nombre',
        status.ALREADY_EXISTS,
      );
    }
  }

  private requireAccountId(accountId?: string): string {
    if (!accountId?.trim()) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'account_id requerido');
    }
    return accountId.trim();
  }

  private requireProfileId(profileId?: string): string {
    if (!profileId?.trim()) {
      throw this.profileNotFound();
    }
    return profileId.trim();
  }

  private requireProfileName(name?: string): string {
    if (!name?.trim()) {
      throw rpcError(AUTH_ERRORS.UNAUTHORIZED, 'Nombre de perfil requerido');
    }
    return name.trim();
  }

  private normalizeProfileName(name: string): string {
    return name.trim().toLowerCase();
  }

  private normalizeNullable(value?: string): string | null {
    return value?.trim() || null;
  }

  private profileNotFound() {
    return rpcError(
      AUTH_ERRORS.PROFILE_NOT_FOUND,
      'Perfil no encontrado',
      status.NOT_FOUND,
    );
  }

  private mapProfile(profile: Profile) {
    return {
      id: profile.id,
      accountId: profile.accountId,
      name: profile.name,
      avatarUrl: profile.avatarUrl ?? '',
      isDefault: profile.isDefault,
      createdAt: profile.createdAt.toISOString(),
      active: profile.active,
    };
  }
}
