import { RpcException } from '@nestjs/microservices';
import * as bcrypt from 'bcrypt';
import { AccountRole, AccountStatus, Profile } from '../database/entities';
import { ProfilesService } from './profiles.service';

const account = {
  id: 'account-1',
  email: 'user@example.com',
  passwordHash: null,
  role: AccountRole.USER,
  status: AccountStatus.ACTIVE,
  emailVerified: false,
  oauthProvider: null,
  oauthId: null,
  createdAt: new Date('2026-06-01T00:00:00.000Z'),
  updatedAt: new Date('2026-06-01T00:00:00.000Z'),
  profiles: [],
  sessions: [],
  credentialAudits: [],
};

function makeProfile(input: Partial<Profile> = {}): Profile {
  return {
    id: 'profile-1',
    accountId: 'account-1',
    name: 'Principal',
    nameNormalized: 'principal',
    avatarUrl: null,
    isDefault: true,
    active: true,
    isChild: false,
    parentalControlEnabled: false,
    parentalPinHash: null,
    maxAllowedRating: 'ALL',
    createdAt: new Date('2026-06-01T00:00:00.000Z'),
    deletedAt: null,
    account,
    ...input,
  };
}

describe('ProfilesService', () => {
  let service: ProfilesService;
  let profileRepository: {
    countActiveByAccount: jest.Mock;
    countActiveRegularByAccount: jest.Mock;
    findActiveChildByAccount: jest.Mock;
    findActiveByName: jest.Mock;
    create: jest.Mock;
    listActiveByAccount: jest.Mock;
    findActiveByIdAndAccount: jest.Mock;
    update: jest.Mock;
    configureParentalControl: jest.Mock;
    deleteProfile: jest.Mock;
  };

  beforeEach(() => {
    profileRepository = {
      countActiveByAccount: jest.fn(),
      countActiveRegularByAccount: jest.fn(),
      findActiveChildByAccount: jest.fn(),
      findActiveByName: jest.fn(),
      create: jest.fn(),
      listActiveByAccount: jest.fn(),
      findActiveByIdAndAccount: jest.fn(),
      update: jest.fn(),
      configureParentalControl: jest.fn(),
      deleteProfile: jest.fn(),
    };
    service = new ProfilesService(profileRepository as never);
  });

  // ──────────────────────────────── createProfile ───────────────────────────

  it('creates a profile when limit and name are valid', async () => {
    const profile = makeProfile({ id: 'profile-2', name: 'Kids', nameNormalized: 'kids', isDefault: false });
    profileRepository.countActiveRegularByAccount.mockResolvedValue(1);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.create.mockResolvedValue(profile);

    const response = await service.createProfile({
      accountId: 'account-1',
      name: ' Kids ',
      avatarUrl: 'https://img.example/avatar.png',
    });

    expect(profileRepository.findActiveByName).toHaveBeenCalledWith('account-1', 'kids', undefined);
    expect(profileRepository.create).toHaveBeenCalledWith({
      accountId: 'account-1',
      name: 'Kids',
      avatarUrl: 'https://img.example/avatar.png',
      isChild: false,
      parentalControlEnabled: false,
      parentalPinHash: null,
      maxAllowedRating: 'ALL',
    });
    expect(response.profile.name).toBe('Kids');
    expect(response.profile.active).toBe(true);
  });

  it('rejects creating a sixth regular active profile', async () => {
    profileRepository.countActiveRegularByAccount.mockResolvedValue(5);

    await expect(
      service.createProfile({ accountId: 'account-1', name: 'Extra' }),
    ).rejects.toBeInstanceOf(RpcException);
    expect(profileRepository.create).not.toHaveBeenCalled();
  });

  it('rejects duplicate profile names case-insensitively', async () => {
    profileRepository.countActiveRegularByAccount.mockResolvedValue(1);
    profileRepository.findActiveByName.mockResolvedValue(makeProfile());

    await expect(
      service.createProfile({ accountId: 'account-1', name: 'principal' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects createProfile when accountId is missing', async () => {
    await expect(
      service.createProfile({ accountId: '', name: 'Kids' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects createProfile when profile name is missing', async () => {
    await expect(
      service.createProfile({ accountId: 'account-1', name: '' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('stores null avatarUrl when empty string is provided', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    profileRepository.countActiveRegularByAccount.mockResolvedValue(1);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.create.mockResolvedValue(profile);

    await service.createProfile({ accountId: 'account-1', name: 'Kids', avatarUrl: '  ' });

    expect(profileRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ avatarUrl: null }),
    );
  });

  it('creates a child profile with hashed parental PIN', async () => {
    const profile = makeProfile({
      id: 'profile-2',
      name: 'Kids',
      nameNormalized: 'kids',
      isDefault: false,
      isChild: true,
      parentalControlEnabled: true,
      parentalPinHash: 'hashed-pin',
      maxAllowedRating: 'PG13',
    });
    profileRepository.findActiveChildByAccount.mockResolvedValue(null);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.create.mockResolvedValue(profile);

    const response = await service.createProfile({
      accountId: 'account-1',
      name: 'Kids',
      isChild: true,
      parentalPin: '1234',
      maxAllowedRating: 'PG-13',
    });

    expect(profileRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        isChild: true,
        parentalControlEnabled: true,
        parentalPinHash: expect.any(String),
        maxAllowedRating: 'PG13',
      }),
    );
    expect(response.profile.isChild).toBe(true);
    expect(response.profile.hasParentalPin).toBe(true);
    expect(response.profile.maxAllowedRating).toBe('PG13');
  });

  it('rejects a parental PIN that is not exactly four digits', async () => {
    profileRepository.findActiveChildByAccount.mockResolvedValue(null);
    profileRepository.findActiveByName.mockResolvedValue(null);

    await expect(
      service.createProfile({
        accountId: 'account-1',
        name: 'Kids',
        isChild: true,
        parentalPin: '12ab',
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects creating a child profile without parental PIN', async () => {
    profileRepository.findActiveChildByAccount.mockResolvedValue(null);
    profileRepository.findActiveByName.mockResolvedValue(null);

    await expect(
      service.createProfile({ accountId: 'account-1', name: 'Kids', isChild: true }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('allows one child profile even when regular profile limit is reached', async () => {
    const profile = makeProfile({ id: 'profile-kids', isDefault: false, isChild: true, parentalControlEnabled: true, parentalPinHash: 'hashed-pin' });
    profileRepository.countActiveRegularByAccount.mockResolvedValue(5);
    profileRepository.findActiveChildByAccount.mockResolvedValue(null);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.create.mockResolvedValue(profile);

    const response = await service.createProfile({
      accountId: 'account-1',
      name: 'Kids',
      isChild: true,
      parentalPin: '1234',
    });

    expect(profileRepository.create).toHaveBeenCalled();
    expect(response.profile.isChild).toBe(true);
  });

  it('rejects creating a second child profile', async () => {
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.findActiveChildByAccount.mockResolvedValue(makeProfile({ id: 'child-1', isChild: true }));

    await expect(service.createProfile({
      accountId: 'account-1',
      name: 'Otro infantil',
      isChild: true,
      parentalPin: '1234',
    })).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── listProfiles ────────────────────────────

  it('lists only active profiles for the provided account', async () => {
    profileRepository.listActiveByAccount.mockResolvedValue([
      makeProfile(),
      makeProfile({ id: 'profile-2', name: 'Kids', isDefault: false }),
    ]);

    const response = await service.listProfiles({ accountId: 'account-1' });

    expect(profileRepository.listActiveByAccount).toHaveBeenCalledWith('account-1');
    expect(response.profiles).toHaveLength(2);
  });

  it('returns empty list when account has no active profiles', async () => {
    profileRepository.listActiveByAccount.mockResolvedValue([]);

    const response = await service.listProfiles({ accountId: 'account-1' });

    expect(response.profiles).toHaveLength(0);
  });

  it('rejects listProfiles when accountId is missing', async () => {
    await expect(
      service.listProfiles({ accountId: '' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── updateProfile ───────────────────────────

  it('updates a profile owned by the account', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    const updatedProfile = makeProfile({ id: 'profile-2', name: 'Adults', nameNormalized: 'adults', isDefault: false });
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.update.mockResolvedValue(updatedProfile);

    const response = await service.updateProfile({
      accountId: 'account-1',
      profileId: 'profile-2',
      name: 'Adults',
      avatarUrl: '',
    });

    expect(profileRepository.update).toHaveBeenCalledWith({ profile, name: 'Adults', avatarUrl: null });
    expect(response.profile.name).toBe('Adults');
  });

  it('rejects updating a profile that does not belong to the account', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(null);

    await expect(
      service.updateProfile({ accountId: 'account-1', profileId: 'foreign-profile', name: 'Adults' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects updateProfile when name is duplicated for this account', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);
    profileRepository.findActiveByName.mockResolvedValue(makeProfile()); // name taken

    await expect(
      service.updateProfile({ accountId: 'account-1', profileId: 'profile-2', name: 'Principal' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects updateProfile when profileId is missing', async () => {
    await expect(
      service.updateProfile({ accountId: 'account-1', profileId: '', name: 'Adults' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── deleteProfile ───────────────────────────

  it('deletes a profile when more than one active profile exists', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);
    profileRepository.countActiveByAccount.mockResolvedValue(2);

    const response = await service.deleteProfile({ accountId: 'account-1', profileId: 'profile-2' });

    expect(profileRepository.deleteProfile).toHaveBeenCalledWith(profile);
    expect(response.success).toBe(true);
  });

  it('rejects deleting the only active profile', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile());
    profileRepository.countActiveByAccount.mockResolvedValue(1);

    await expect(
      service.deleteProfile({ accountId: 'account-1', profileId: 'profile-1' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects deleteProfile when profile is not found', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(null);

    await expect(
      service.deleteProfile({ accountId: 'account-1', profileId: 'ghost-profile' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects deleteProfile when profileId is missing', async () => {
    await expect(
      service.deleteProfile({ accountId: 'account-1', profileId: '' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  // ──────────────────────────────── selectProfile ───────────────────────────

  it('selects an existing active profile', async () => {
    const profile = makeProfile();
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);

    const response = await service.selectProfile({ accountId: 'account-1', profileId: 'profile-1' });

    expect(profileRepository.findActiveByIdAndAccount).toHaveBeenCalledWith('profile-1', 'account-1');
    expect(response.profile.id).toBe('profile-1');
    expect(response.profile.isDefault).toBe(true);
  });

  it('rejects selectProfile when profile does not belong to account', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(null);

    await expect(
      service.selectProfile({ accountId: 'account-1', profileId: 'foreign-profile' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects selectProfile when accountId is missing', async () => {
    await expect(
      service.selectProfile({ accountId: '', profileId: 'profile-1' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects selectProfile when profileId is missing', async () => {
    await expect(
      service.selectProfile({ accountId: 'account-1', profileId: '' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('maps avatarUrl to empty string when null', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile({ avatarUrl: null }));

    const response = await service.selectProfile({ accountId: 'account-1', profileId: 'profile-1' });

    expect(response.profile.avatarUrl).toBe('');
  });

  it('configures parental control on an existing profile', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    const updatedProfile = makeProfile({
      id: 'profile-2',
      isDefault: false,
      isChild: true,
      parentalControlEnabled: true,
      parentalPinHash: 'hashed-pin',
      maxAllowedRating: 'PG13',
    });
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);
    profileRepository.findActiveChildByAccount.mockResolvedValue(null);
    profileRepository.configureParentalControl.mockResolvedValue(updatedProfile);

    const response = await service.configureParentalControl({
      accountId: 'account-1',
      profileId: 'profile-2',
      isChild: true,
      parentalControlEnabled: true,
      parentalPin: '1234',
      maxAllowedRating: 'PG13',
    });

    expect(profileRepository.configureParentalControl).toHaveBeenCalledWith(
      expect.objectContaining({
        profile,
        isChild: true,
        parentalControlEnabled: true,
        parentalPinHash: expect.any(String),
        maxAllowedRating: 'PG13',
      }),
    );
    expect(response.profile.parentalControlEnabled).toBe(true);
  });

  it('rejects converting a second profile to child', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile({ id: 'profile-2', isDefault: false, isChild: false }));
    profileRepository.findActiveChildByAccount.mockResolvedValue(makeProfile({ id: 'child-1', isChild: true }));

    await expect(service.configureParentalControl({
      accountId: 'account-1',
      profileId: 'profile-2',
      isChild: true,
      parentalPin: '1234',
    })).rejects.toBeInstanceOf(RpcException);
  });

  it('rejects converting the child profile to regular when regular limit is reached', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile({ id: 'child-1', isDefault: false, isChild: true }));
    profileRepository.countActiveRegularByAccount.mockResolvedValue(5);

    await expect(service.configureParentalControl({
      accountId: 'account-1',
      profileId: 'child-1',
      isChild: false,
    })).rejects.toBeInstanceOf(RpcException);
  });

  it('requires a PIN when enabling parental control for the first time', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile({ parentalPinHash: null }));

    await expect(
      service.configureParentalControl({
        accountId: 'account-1',
        profileId: 'profile-1',
        parentalControlEnabled: true,
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('validates a correct parental PIN', async () => {
    const hash = await bcrypt.hash('1234', 12);
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile({ parentalPinHash: hash }));

    const response = await service.validateParentalPin({
      accountId: 'account-1',
      profileId: 'profile-1',
      parentalPin: '1234',
    });

    expect(response.valid).toBe(true);
  });

  it('rejects an incorrect parental PIN', async () => {
    const hash = await bcrypt.hash('1234', 12);
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(makeProfile({ parentalPinHash: hash }));

    const response = await service.validateParentalPin({
      accountId: 'account-1',
      profileId: 'profile-1',
      parentalPin: '9999',
    });

    expect(response.valid).toBe(false);
  });

  it('returns profile restrictions without exposing the PIN hash', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(
      makeProfile({ isChild: true, parentalControlEnabled: true, parentalPinHash: 'hash', maxAllowedRating: 'ALL' }),
    );

    const response = await service.getProfileRestrictions({ accountId: 'account-1', profileId: 'profile-1' });

    expect(response).toEqual({
      profileId: 'profile-1',
      isChild: true,
      parentalControlEnabled: true,
      hasParentalPin: true,
      maxAllowedRating: 'ALL',
    });
  });
});
