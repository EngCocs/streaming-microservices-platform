import { PlaybackController } from './playback.controller';

describe('PlaybackController', () => {
  let saveProgress: jest.Mock;
  let getResumePoint: jest.Mock;
  let getRecentPlayback: jest.Mock;
  let controller: PlaybackController;

  beforeEach(() => {
    saveProgress = jest.fn().mockResolvedValue(undefined);
    getResumePoint = jest.fn();
    getRecentPlayback = jest.fn();
    controller = new PlaybackController({
      saveProgress,
      getResumePoint,
      getRecentPlayback,
      clearHistoryItem: jest.fn(),
    } as never);
  });

  it('forwards secondStopped when saving progress', async () => {
    await controller.saveProgress({
      profileId: 1,
      contentId: 'content-1',
      contentType: 'movie',
      minuteStopped: 1,
      secondStopped: 85,
      season: 0,
      episode: 0,
    });

    expect(saveProgress).toHaveBeenCalledWith(1, 'content-1', 'movie', 1, null, null, 85);
  });

  it('treats proto3 default zero seconds as missing when minuteStopped is present', async () => {
    await controller.saveProgress({
      profileId: 1,
      contentId: 'content-1',
      contentType: 'movie',
      minuteStopped: 2,
      secondStopped: 0,
      season: 0,
      episode: 0,
    });

    expect(saveProgress).toHaveBeenCalledWith(1, 'content-1', 'movie', 2, null, null, null);
  });

  it('returns secondStopped in resume response', async () => {
    getResumePoint.mockResolvedValue({
      minute_stopped: 2,
      second_stopped: 125,
      season: null,
      episode: null,
      content_type: 'movie',
    });

    const result = await controller.getResumePoint({ profileId: 1, contentId: 'content-1' });

    expect(result).toEqual({
      minuteStopped: 2,
      secondStopped: 125,
      season: 0,
      episode: 0,
      contentType: 'movie',
    });
  });

  it('returns secondStopped in recent playback items', async () => {
    getRecentPlayback.mockResolvedValue([
      {
        content_id: 'content-1',
        content_type: 'movie',
        minute_stopped: 2,
        second_stopped: 125,
        season: null,
        episode: null,
        updated_at: new Date('2026-01-01T00:00:00.000Z'),
      },
    ]);

    const result = await controller.getRecentPlayback({ profileId: 1 });

    expect(result).toEqual({
      items: [{
        contentId: 'content-1',
        contentType: 'movie',
        minuteStopped: 2,
        secondStopped: 125,
        season: 0,
        episode: 0,
        updatedAt: '2026-01-01T00:00:00.000Z',
      }],
    });
  });
});
