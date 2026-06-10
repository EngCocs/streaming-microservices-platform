import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DEFAULT_PROFILE_NAME } from '../auth.constants';
import { Account, AccountStatus, Profile } from '../../database/entities';

export interface CreateAccountWithDefaultProfileInput {
  email: string;
  passwordHash: string | null;
  name?: string;
  emailVerified?: boolean;
  oauthProvider?: string | null;
  oauthId?: string | null;
}

export interface AccountWithDefaultProfile {
  account: Account;
  defaultProfile: Profile;
}

@Injectable()
export class AccountRepository {
  constructor(
    @InjectRepository(Account)
    private readonly repository: Repository<Account>,
    private readonly dataSource: DataSource,
  ) {}

  findByEmail(email: string): Promise<Account | null> {
    return this.repository.findOne({ where: { email: email.toLowerCase() } });
  }

  findById(id: string): Promise<Account | null> {
    return this.repository.findOne({ where: { id } });
  }

  findByOAuth(provider: string, oauthId: string): Promise<Account | null> {
    return this.repository.findOne({
      where: { oauthProvider: provider, oauthId },
    });
  }

  async createWithDefaultProfile(
    input: CreateAccountWithDefaultProfileInput,
  ): Promise<AccountWithDefaultProfile> {
    return this.dataSource.transaction(async (manager) => {
      const account = manager.create(Account, {
        email: input.email.toLowerCase().trim(),
        passwordHash: input.passwordHash,
        status: AccountStatus.ACTIVE,
        emailVerified: input.emailVerified ?? false,
        oauthProvider: input.oauthProvider ?? null,
        oauthId: input.oauthId ?? null,
      });
      const savedAccount = await manager.save(account);

      const profileName = input.name?.trim() || DEFAULT_PROFILE_NAME;
      const defaultProfile = manager.create(Profile, {
        accountId: savedAccount.id,
        name: profileName,
        nameNormalized: profileName.toLowerCase(),
        avatarUrl: null,
        isDefault: true,
        active: true,
      });
      const savedProfile = await manager.save(defaultProfile);

      return { account: savedAccount, defaultProfile: savedProfile };
    });
  }

  async findDefaultProfile(accountId: string): Promise<Profile | null> {
    return this.dataSource.getRepository(Profile).findOne({
      where: { accountId, isDefault: true, active: true },
      order: { createdAt: 'ASC' },
    });
  }

  async updateEmail(accountId: string, newEmail: string): Promise<void> {
    await this.repository.update({ id: accountId }, { email: newEmail, emailVerified: false });
  }

  async updatePassword(accountId: string, newPasswordHash: string): Promise<void> {
    await this.repository.update({ id: accountId }, { passwordHash: newPasswordHash });
  }

  async findAllEmails(): Promise<string[]> {
    const accounts = await this.repository.find({ select: ['email'] });
    return accounts.map((a) => a.email);
  }
}
