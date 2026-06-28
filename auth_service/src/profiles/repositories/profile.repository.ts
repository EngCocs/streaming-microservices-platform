import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Not, Repository } from 'typeorm';
import { Profile } from '../../database/entities';

export interface CreateProfileInput {
  accountId: string;
  name: string;
  avatarUrl?: string | null;
  isChild?: boolean;
  parentalControlEnabled?: boolean;
  parentalPinHash?: string | null;
  maxAllowedRating?: string;
}

export interface UpdateProfileInput {
  profile: Profile;
  name: string;
  avatarUrl?: string | null;
}

export interface ConfigureParentalControlInput {
  profile: Profile;
  isChild: boolean;
  parentalControlEnabled: boolean;
  parentalPinHash?: string | null;
  maxAllowedRating: string;
}

@Injectable()
export class ProfileRepository {
  constructor(
    @InjectRepository(Profile)
    private readonly repository: Repository<Profile>,
    private readonly dataSource: DataSource,
  ) {}

  listActiveByAccount(accountId: string): Promise<Profile[]> {
    return this.repository.find({
      where: { accountId, active: true, deletedAt: IsNull() },
      order: { createdAt: 'ASC' },
    });
  }

  countActiveByAccount(accountId: string): Promise<number> {
    return this.repository.count({
      where: { accountId, active: true, deletedAt: IsNull() },
    });
  }

  countActiveRegularByAccount(accountId: string): Promise<number> {
    return this.repository.count({
      where: { accountId, active: true, deletedAt: IsNull(), isChild: false },
    });
  }

  findActiveChildByAccount(accountId: string, excludeProfileId?: string): Promise<Profile | null> {
    return this.repository.findOne({
      where: {
        accountId,
        active: true,
        deletedAt: IsNull(),
        isChild: true,
        ...(excludeProfileId ? { id: Not(excludeProfileId) } : {}),
      },
    });
  }

  findActiveByIdAndAccount(
    profileId: string,
    accountId: string,
  ): Promise<Profile | null> {
    return this.repository.findOne({
      where: { id: profileId, accountId, active: true, deletedAt: IsNull() },
    });
  }

  findActiveByName(
    accountId: string,
    nameNormalized: string,
    excludeProfileId?: string,
  ): Promise<Profile | null> {
    return this.repository.findOne({
      where: {
        accountId,
        nameNormalized,
        active: true,
        deletedAt: IsNull(),
        ...(excludeProfileId ? { id: Not(excludeProfileId) } : {}),
      },
    });
  }

  create(input: CreateProfileInput): Promise<Profile> {
    const name = input.name.trim();
    return this.repository.save(
      this.repository.create({
        accountId: input.accountId,
        name,
        nameNormalized: name.toLowerCase(),
        avatarUrl: input.avatarUrl ?? null,
        isDefault: false,
        active: true,
        isChild: input.isChild ?? false,
        parentalControlEnabled: input.parentalControlEnabled ?? false,
        parentalPinHash: input.parentalPinHash ?? null,
        maxAllowedRating: input.maxAllowedRating ?? 'ALL',
      }),
    );
  }

  update(input: UpdateProfileInput): Promise<Profile> {
    const name = input.name.trim();
    input.profile.name = name;
    input.profile.nameNormalized = name.toLowerCase();
    input.profile.avatarUrl = input.avatarUrl ?? null;
    return this.repository.save(input.profile);
  }

  configureParentalControl(input: ConfigureParentalControlInput): Promise<Profile> {
    input.profile.isChild = input.isChild;
    input.profile.parentalControlEnabled = input.parentalControlEnabled;
    input.profile.maxAllowedRating = input.maxAllowedRating;
    if (input.parentalPinHash !== undefined) {
      input.profile.parentalPinHash = input.parentalPinHash;
    }
    return this.repository.save(input.profile);
  }

  async deleteProfile(profile: Profile): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const wasDefault = profile.isDefault;
      profile.active = false;
      profile.deletedAt = new Date();
      profile.isDefault = false;
      await manager.save(profile);

      if (!wasDefault) {
        return;
      }

      const replacement = await manager.findOne(Profile, {
        where: {
          accountId: profile.accountId,
          active: true,
          deletedAt: IsNull(),
        },
        order: { createdAt: 'ASC' },
      });
      if (replacement) {
        replacement.isDefault = true;
        await manager.save(replacement);
      }
    });
  }
}
