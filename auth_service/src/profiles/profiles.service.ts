import { Injectable } from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import * as bcrypt from 'bcrypt';
import { AUTH_ERRORS } from '../common/errors';
import { rpcError } from '../common/rpc-error';
import { Profile } from '../database/entities';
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
import type {
  DeleteProfileResponse,
  ProfileRestrictionsResponse,
  ListProfilesResponse,
  ProfileResponse,
  ValidateParentalPinResponse,
} from './interfaces/profile-response.interface';
import { ProfileRepository } from './repositories/profile.repository';

const MAX_ACTIVE_PROFILES = 5;
const ALLOWED_AGE_RATINGS = new Set(['ALL', 'PG13', 'R']);

@Injectable()
export class ProfilesService {
  constructor(private readonly profileRepository: ProfileRepository) {}

  async createProfile(request: CreateProfileRequest): Promise<ProfileResponse> {
    const accountId = this.requireAccountId(request.accountId);
    const name = this.requireProfileName(request.name);
    await this.ensureNameAvailable(accountId, name);
    const isChild = Boolean(request.isChild);
    if (isChild) {
      await this.ensureNoExistingChildProfile(accountId);
    } else {
      await this.ensureRegularProfileLimit(accountId);
    }

    const maxAllowedRating = this.normalizeAgeRating(request.maxAllowedRating ?? 'ALL');
    if (isChild && !request.parentalPin) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'PIN parental requerido para crear un perfil infantil',
        status.INVALID_ARGUMENT,
      );
    }
    const parentalPinHash = request.parentalPin
      ? await this.hashRequiredParentalPin(request.parentalPin)
      : null;

    const profile = await this.profileRepository.create({
      accountId,
      name,
      avatarUrl: this.normalizeNullable(request.avatarUrl),
      isChild,
      parentalControlEnabled: isChild || Boolean(parentalPinHash),
      parentalPinHash,
      maxAllowedRating,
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

  async configureParentalControl(
    request: ConfigureParentalControlRequest,
  ): Promise<ProfileResponse> {
    const profile = await this.getRequiredProfile(request.accountId, request.profileId);
    const isChild = request.isChild ?? profile.isChild;
    if (isChild && !profile.isChild) {
      await this.ensureNoExistingChildProfile(profile.accountId, profile.id);
    } else if (!isChild && profile.isChild) {
      await this.ensureRegularProfileLimit(profile.accountId);
    }

    const parentalControlEnabled = (request.parentalControlEnabled ?? profile.parentalControlEnabled) || isChild;
    const maxAllowedRating = this.normalizeAgeRating(request.maxAllowedRating ?? profile.maxAllowedRating ?? 'ALL');
    const parentalPinHash = request.parentalPin
      ? await this.hashRequiredParentalPin(request.parentalPin)
      : undefined;

    if (parentalControlEnabled && !profile.parentalPinHash && !parentalPinHash) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'PIN parental requerido para activar el control parental',
        status.INVALID_ARGUMENT,
      );
    }

    const updatedProfile = await this.profileRepository.configureParentalControl({
      profile,
      isChild,
      parentalControlEnabled,
      parentalPinHash,
      maxAllowedRating,
    });

    return { profile: this.mapProfile(updatedProfile) };
  }

  async validateParentalPin(
    request: ValidateParentalPinRequest,
  ): Promise<ValidateParentalPinResponse> {
    const profile = await this.getRequiredProfile(request.accountId, request.profileId);
    if (!profile.parentalPinHash) {
      return { valid: false };
    }
    if (!this.isValidParentalPin(request.parentalPin)) {
      return { valid: false };
    }
    return { valid: await bcrypt.compare(request.parentalPin, profile.parentalPinHash) };
  }

  async getProfileRestrictions(
    request: GetProfileRestrictionsRequest,
  ): Promise<ProfileRestrictionsResponse> {
    const profile = await this.getRequiredProfile(request.accountId, request.profileId);
    return {
      profileId: profile.id,
      isChild: profile.isChild,
      parentalControlEnabled: profile.parentalControlEnabled,
      hasParentalPin: Boolean(profile.parentalPinHash),
      maxAllowedRating: profile.maxAllowedRating,
    };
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

  private async ensureRegularProfileLimit(accountId: string): Promise<void> {
    const activeRegularCount = await this.profileRepository.countActiveRegularByAccount(accountId);
    if (activeRegularCount >= MAX_ACTIVE_PROFILES) {
      throw rpcError(
        AUTH_ERRORS.PROFILE_LIMIT_REACHED,
        'La cuenta ya tiene el maximo de perfiles regulares',
        status.FAILED_PRECONDITION,
      );
    }
  }

  private async ensureNoExistingChildProfile(accountId: string, excludeProfileId?: string): Promise<void> {
    const existingChild = await this.profileRepository.findActiveChildByAccount(accountId, excludeProfileId);
    if (existingChild) {
      throw rpcError(
        AUTH_ERRORS.PROFILE_LIMIT_REACHED,
        'La cuenta ya tiene un perfil infantil',
        status.FAILED_PRECONDITION,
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

  private async getRequiredProfile(accountId?: string, profileId?: string): Promise<Profile> {
    const normalizedAccountId = this.requireAccountId(accountId);
    const normalizedProfileId = this.requireProfileId(profileId);
    const profile = await this.profileRepository.findActiveByIdAndAccount(
      normalizedProfileId,
      normalizedAccountId,
    );
    if (!profile) {
      throw this.profileNotFound();
    }
    return profile;
  }

  private normalizeAgeRating(value?: string): string {
    const normalized = (value ?? 'ALL').trim().toUpperCase().replace('-', '');
    if (!ALLOWED_AGE_RATINGS.has(normalized)) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'max_allowed_rating debe ser ALL, PG13 o R',
        status.INVALID_ARGUMENT,
      );
    }
    return normalized;
  }

  private async hashRequiredParentalPin(pin?: string): Promise<string> {
    if (!this.isValidParentalPin(pin)) {
      throw rpcError(
        AUTH_ERRORS.UNAUTHORIZED,
        'El PIN parental debe tener exactamente 4 digitos',
        status.INVALID_ARGUMENT,
      );
    }
    return bcrypt.hash(pin, 12);
  }

  private isValidParentalPin(pin?: string): pin is string {
    return /^\d{4}$/.test(pin ?? '');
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
      isChild: profile.isChild,
      parentalControlEnabled: profile.parentalControlEnabled,
      hasParentalPin: Boolean(profile.parentalPinHash),
      maxAllowedRating: profile.maxAllowedRating,
    };
  }
}
