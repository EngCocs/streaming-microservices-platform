import { of } from 'rxjs';
import { CatalogController } from './catalog.controller';

describe('CatalogController recommendations', () => {
  it('returns the Recomendados para ti section using recent playback ids', async () => {
    const getRecentPlayback = jest.fn().mockReturnValue(of({
      items: [
        { contentId: '44444444-4444-4444-4444-444444444401' },
        { content_id: '44444444-4444-4444-4444-444444444402' },
      ],
    }));
    const getPersonalizedRecommendations = jest.fn().mockReturnValue(of({
      items: [{ contentId: '44444444-4444-4444-4444-444444444403', title: 'Nueva aventura' }],
    }));

    const controller = new CatalogController(
      { getService: jest.fn().mockReturnValue({ getPersonalizedRecommendations }) } as never,
      { getService: jest.fn().mockReturnValue({ getRecentPlayback }) } as never,
      { getService: jest.fn().mockReturnValue({}) } as never,
      { getService: jest.fn().mockReturnValue({}) } as never,
    );
    controller.onModuleInit();

    const result = await controller.recommendationsForYou(
      { profileId: '7', limit: '5' },
      { user: { accountId: '1' }, headers: {} },
    );

    expect(result.sectionTitle).toBe('Recomendados para ti');
    expect(result.items).toHaveLength(1);
    expect(getRecentPlayback).toHaveBeenCalledWith({ profileId: 7 });
    expect(getPersonalizedRecommendations).toHaveBeenCalledWith({
      profileId: '7',
      recentContentIds: [
        '44444444-4444-4444-4444-444444444401',
        '44444444-4444-4444-4444-444444444402',
      ],
      limit: 5,
    });
  });
});
