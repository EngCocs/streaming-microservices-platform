import { RpcException } from '@nestjs/microservices';
import { AccountStatus, Profile } from '../database/entities';
import { ProfilesService } from './profiles.service';

const account = {
  id: 'account-1',
  email: 'user@example.com',
  passwordHash: null,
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
    findActiveByName: jest.Mock;
    create: jest.Mock;
    listActiveByAccount: jest.Mock;
    findActiveByIdAndAccount: jest.Mock;
    update: jest.Mock;
    deleteProfile: jest.Mock;
  };

  beforeEach(() => {
    profileRepository = {
      countActiveByAccount: jest.fn(),
      findActiveByName: jest.fn(),
      create: jest.fn(),
      listActiveByAccount: jest.fn(),
      findActiveByIdAndAccount: jest.fn(),
      update: jest.fn(),
      deleteProfile: jest.fn(),
    };
    service = new ProfilesService(profileRepository as never);
  });

  it('creates a profile when limit and name are valid', async () => {
    const profile = makeProfile({
      id: 'profile-2',
      name: 'Kids',
      nameNormalized: 'kids',
      isDefault: false,
    });
    profileRepository.countActiveByAccount.mockResolvedValue(1);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.create.mockResolvedValue(profile);

    const response = await service.createProfile({
      accountId: 'account-1',
      name: ' Kids ',
      avatarUrl: 'https://img.example/avatar.png',
    });

    expect(profileRepository.findActiveByName).toHaveBeenCalledWith(
      'account-1',
      'kids',
      undefined,
    );
    expect(profileRepository.create).toHaveBeenCalledWith({
      accountId: 'account-1',
      name: 'Kids',
      avatarUrl: 'https://img.example/avatar.png',
    });
    expect(response.profile.name).toBe('Kids');
    expect(response.profile.active).toBe(true);
  });

  it('rejects creating a sixth active profile', async () => {
    profileRepository.countActiveByAccount.mockResolvedValue(5);

    await expect(
      service.createProfile({ accountId: 'account-1', name: 'Extra' }),
    ).rejects.toBeInstanceOf(RpcException);
    expect(profileRepository.create).not.toHaveBeenCalled();
  });

  it('rejects duplicate profile names case-insensitively', async () => {
    profileRepository.countActiveByAccount.mockResolvedValue(1);
    profileRepository.findActiveByName.mockResolvedValue(makeProfile());

    await expect(
      service.createProfile({ accountId: 'account-1', name: 'principal' }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('lists only active profiles for the provided account', async () => {
    profileRepository.listActiveByAccount.mockResolvedValue([
      makeProfile(),
      makeProfile({ id: 'profile-2', name: 'Kids', isDefault: false }),
    ]);

    const response = await service.listProfiles({ accountId: 'account-1' });

    expect(profileRepository.listActiveByAccount).toHaveBeenCalledWith('account-1');
    expect(response.profiles).toHaveLength(2);
  });

  it('updates a profile owned by the account', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    const updatedProfile = makeProfile({
      id: 'profile-2',
      name: 'Adults',
      nameNormalized: 'adults',
      isDefault: false,
    });
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);
    profileRepository.findActiveByName.mockResolvedValue(null);
    profileRepository.update.mockResolvedValue(updatedProfile);

    const response = await service.updateProfile({
      accountId: 'account-1',
      profileId: 'profile-2',
      name: 'Adults',
      avatarUrl: '',
    });

    expect(profileRepository.update).toHaveBeenCalledWith({
      profile,
      name: 'Adults',
      avatarUrl: null,
    });
    expect(response.profile.name).toBe('Adults');
  });

  it('rejects updating a profile that does not belong to the account', async () => {
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(null);

    await expect(
      service.updateProfile({
        accountId: 'account-1',
        profileId: 'foreign-profile',
        name: 'Adults',
      }),
    ).rejects.toBeInstanceOf(RpcException);
  });

  it('deletes a profile when more than one active profile exists', async () => {
    const profile = makeProfile({ id: 'profile-2', isDefault: false });
    profileRepository.findActiveByIdAndAccount.mockResolvedValue(profile);
    profileRepository.countActiveByAccount.mockResolvedValue(2);

    const response = await service.deleteProfile({
      accountId: 'account-1',
      profileId: 'profile-2',
    });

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
});
