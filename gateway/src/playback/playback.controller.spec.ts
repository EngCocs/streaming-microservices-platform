import { ForbiddenException } from '@nestjs/common';
import { of } from 'rxjs';
import { PlaybackController } from './playback.controller';

describe('PlaybackController parental control', () => {
  let controller: PlaybackController;
  let saveProgress: jest.Mock;
  let getContentDetail: jest.Mock;
  let getProfileRestrictions: jest.Mock;
  let validateParentalPin: jest.Mock;

  beforeEach(() => {
    saveProgress = jest.fn().mockReturnValue(of({ success: true }));
    getContentDetail = jest.fn().mockReturnValue(of({ ageRating: 'R' }));
    getProfileRestrictions = jest.fn().mockReturnValue(of({
      profileId: '1',
      isChild: true,
      parentalControlEnabled: true,
      hasParentalPin: true,
      maxAllowedRating: 'PG13',
    }));
    validateParentalPin = jest.fn();

    controller = new PlaybackController(
      { getService: jest.fn().mockReturnValue({ saveProgress }) } as never,
      { getService: jest.fn().mockReturnValue({ getContentDetail }) } as never,
      { getService: jest.fn().mockReturnValue({ getProfileRestrictions, validateParentalPin }) } as never,
    );
    controller.onModuleInit();
  });

  it('blocks restricted content for child profiles when PIN is missing', async () => {
    await expect(controller.saveProgress(
      { profileId: 1, contentId: '44444444-4444-4444-4444-444444444401', contentType: 'movie' },
      { user: { accountId: '1' }, headers: {} },
    )).rejects.toBeInstanceOf(ForbiddenException);

    expect(saveProgress).not.toHaveBeenCalled();
  });

  it('continues playback when parental PIN is valid', async () => {
    validateParentalPin.mockReturnValue(of({ valid: true }));

    const result = await controller.saveProgress(
      { profileId: 1, contentId: '44444444-4444-4444-4444-444444444401', contentType: 'movie', parentalPin: '1234' },
      { user: { accountId: '1' }, headers: {} },
    );

    expect(result).toEqual({ success: true });
    expect(validateParentalPin).toHaveBeenCalledWith({ accountId: '1', profileId: '1', parentalPin: '1234' });
    expect(saveProgress).toHaveBeenCalled();
  });

  it('forwards secondStopped to playback service', async () => {
    getContentDetail.mockReturnValue(of({ ageRating: 'ALL' }));

    await controller.saveProgress(
      {
        profileId: 1,
        contentId: '44444444-4444-4444-4444-444444444401',
        contentType: 'movie',
        minuteStopped: 1,
        secondStopped: 85,
      },
      { user: { accountId: '1' }, headers: {} },
    );

    expect(saveProgress).toHaveBeenCalledWith(expect.objectContaining({
      minuteStopped: 1,
      secondStopped: 85,
    }));
  });

  it('derives secondStopped from minuteStopped for clients that do not send seconds', async () => {
    getContentDetail.mockReturnValue(of({ ageRating: 'ALL' }));

    await controller.saveProgress(
      {
        profileId: 1,
        contentId: '44444444-4444-4444-4444-444444444401',
        contentType: 'movie',
        minuteStopped: 2,
      },
      { user: { accountId: '1' }, headers: {} },
    );

    expect(saveProgress).toHaveBeenCalledWith(expect.objectContaining({
      minuteStopped: 2,
      secondStopped: 120,
    }));
  });

  it('uses profileId from JWT when resume request has no profile header or query', async () => {
    const getResumePoint = jest.fn().mockReturnValue(of({ secondStopped: 0 }));
    controller = new PlaybackController(
      { getService: jest.fn().mockReturnValue({ saveProgress, getResumePoint }) } as never,
      { getService: jest.fn().mockReturnValue({ getContentDetail }) } as never,
      { getService: jest.fn().mockReturnValue({ getProfileRestrictions, validateParentalPin }) } as never,
    );
    controller.onModuleInit();

    await controller.getResume(
      '44444444-4444-4444-4444-444444444401',
      {},
      {},
      { user: { accountId: '1', profileId: '9' }, headers: {} },
    );

    expect(getResumePoint).toHaveBeenCalledWith({
      profileId: 9,
      contentId: '44444444-4444-4444-4444-444444444401',
    });
  });

  it('skips PIN validation when content rating is allowed', async () => {
    getContentDetail.mockReturnValue(of({ ageRating: 'ALL' }));

    await controller.saveProgress(
      { profileId: 1, contentId: '44444444-4444-4444-4444-444444444401', contentType: 'movie' },
      { user: { accountId: '1' }, headers: {} },
    );

    expect(validateParentalPin).not.toHaveBeenCalled();
    expect(saveProgress).toHaveBeenCalled();
  });
});
