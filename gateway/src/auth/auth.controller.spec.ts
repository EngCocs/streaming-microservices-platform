import { ForbiddenException } from '@nestjs/common';
import { of } from 'rxjs';
import { AuthController } from './auth.controller';

describe('AuthController profile parental gates', () => {
  let controller: AuthController;
  let createProfile: jest.Mock;
  let selectProfile: jest.Mock;
  let getProfileRestrictions: jest.Mock;
  let validateParentalPin: jest.Mock;

  beforeEach(() => {
    createProfile = jest.fn().mockReturnValue(of({ profile: { id: '3' } }));
    selectProfile = jest.fn().mockReturnValue(of({ profile: { id: '2', isChild: false } }));
    getProfileRestrictions = jest.fn();
    validateParentalPin = jest.fn();

    controller = new AuthController(
      { getService: jest.fn().mockReturnValue({}) } as never,
      { getService: jest.fn().mockReturnValue({ sendRegistrationEmail: jest.fn() }) } as never,
    );

    (controller as unknown as {
      authService: Record<string, unknown>;
      profileService: Record<string, unknown>;
      notificationService: Record<string, unknown>;
    }).profileService = {
      createProfile,
      selectProfile,
      getProfileRestrictions,
      validateParentalPin,
    };
  });

  it('blocks profile administration from an active child profile', async () => {
    getProfileRestrictions.mockReturnValue(of({ isChild: true }));

    await expect(controller.createProfile(
      { name: 'Nuevo' },
      { user: { accountId: '1' }, headers: { 'x-profile-id': '10' } },
    )).rejects.toBeInstanceOf(ForbiddenException);

    expect(createProfile).not.toHaveBeenCalled();
  });

  it('requires parental PIN when switching from child profile to adult profile', async () => {
    getProfileRestrictions
      .mockReturnValueOnce(of({ isChild: true }))
      .mockReturnValueOnce(of({ isChild: false }));

    await expect(controller.selectProfile(
      '2',
      {},
      { user: { accountId: '1' }, headers: { 'x-profile-id': '10' } },
    )).rejects.toBeInstanceOf(ForbiddenException);

    expect(selectProfile).not.toHaveBeenCalled();
  });

  it('allows switching from child profile to adult profile with valid parental PIN', async () => {
    getProfileRestrictions
      .mockReturnValueOnce(of({ isChild: true }))
      .mockReturnValueOnce(of({ isChild: false }));
    validateParentalPin.mockReturnValue(of({ valid: true }));

    const result = await controller.selectProfile(
      '2',
      { parentalPin: '1234' },
      { user: { accountId: '1' }, headers: { 'x-profile-id': '10' } },
    );

    expect(result).toEqual({ profile: { id: '2', isChild: false } });
    expect(validateParentalPin).toHaveBeenCalledWith({
      accountId: '1',
      profileId: '10',
      parentalPin: '1234',
    });
    expect(selectProfile).toHaveBeenCalledWith({ accountId: '1', profileId: '2' });
  });
});
