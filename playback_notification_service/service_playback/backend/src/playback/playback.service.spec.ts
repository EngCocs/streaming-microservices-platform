import { PlaybackService } from './playback.service';

function makePool() {
  return { query: jest.fn() };
}

describe('PlaybackService', () => {
  let service: PlaybackService;
  let pool: ReturnType<typeof makePool>;

  beforeEach(() => {
    pool = makePool();
    service = new PlaybackService(pool as never);
  });

  // ──────────────────────────────── saveProgress ───────────────────────────

  describe('saveProgress', () => {
    it('upserts progress with all parameters', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.saveProgress(1, 'content-1', 'MOVIE', 30, null, null, 1835);

      expect(pool.query).toHaveBeenLastCalledWith(
        expect.stringContaining('INSERT INTO playback_history'),
        [1, 'content-1', 'MOVIE', 30, 1835, null, null],
      );
    });

    it('converts falsy season/episode to null', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.saveProgress(2, 'content-2', 'SERIES', 15, 0, 0, 930);

      const [, params] = pool.query.mock.calls[pool.query.mock.calls.length - 1];
      expect(params[5]).toBeNull();
      expect(params[6]).toBeNull();
    });

    it('passes season and episode when provided', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.saveProgress(3, 'series-1', 'SERIES', 22, 2, 5, 1342);

      const [, params] = pool.query.mock.calls[pool.query.mock.calls.length - 1];
      expect(params[4]).toBe(1342);
      expect(params[5]).toBe(2);
      expect(params[6]).toBe(5);
    });

    it('derives seconds from minutes when not provided', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.saveProgress(1, 'content-1', 'MOVIE', 10, null, null, null);

      const [, params] = pool.query.mock.calls[pool.query.mock.calls.length - 1];
      expect(params[4]).toBe(600);
    });

    it('resolves without returning a value', async () => {
      pool.query.mockResolvedValue({ rows: [] });
      const result = await service.saveProgress(1, 'c', 'MOVIE', 10, null, null, 600);
      expect(result).toBeUndefined();
    });
  });

  // ──────────────────────────────── getResumePoint ─────────────────────────

  describe('getResumePoint', () => {
    it('returns the stored row when a record exists', async () => {
      const row = { minute_stopped: 45, second_stopped: 2715, season: 1, episode: 3, content_type: 'SERIES' };
      pool.query.mockResolvedValue({ rows: [row] });

      const result = await service.getResumePoint(1, 'series-1');

      expect(result).toEqual(row);
    });

    it('returns default zeroes when no record exists', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await service.getResumePoint(1, 'unknown-content');

      expect(result).toEqual({ minute_stopped: 0, second_stopped: 0, season: 0, episode: 0, content_type: '' });
    });

    it('queries with correct profileId and contentId', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getResumePoint(5, 'movie-99');

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('playback_history'),
        [5, 'movie-99'],
      );
    });
  });

  // ──────────────────────────────── getRecentPlayback ──────────────────────

  describe('getRecentPlayback', () => {
    it('returns all rows from the view', async () => {
      const rows = [
        { content_id: 'c1', content_type: 'MOVIE', minute_stopped: 10, second_stopped: 615, season: null, episode: null, updated_at: new Date() },
        { content_id: 'c2', content_type: 'SERIES', minute_stopped: 20, second_stopped: 1210, season: 1, episode: 2, updated_at: new Date() },
      ];
      pool.query.mockResolvedValue({ rows });

      const result = await service.getRecentPlayback(1);

      expect(result).toHaveLength(2);
      expect(result[0].content_id).toBe('c1');
    });

    it('returns an empty array when the profile has no history', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await service.getRecentPlayback(99);

      expect(result).toEqual([]);
    });

    it('queries the v_continue_watching view filtered by profileId', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getRecentPlayback(7);

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('v_continue_watching'),
        [7],
      );
    });
  });

  // ──────────────────────────────── clearHistoryItem ───────────────────────

  describe('clearHistoryItem', () => {
    it('executes a DELETE query for the given profileId and contentId', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await service.clearHistoryItem(1, 'content-1');

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM playback_history'),
        [1, 'content-1'],
      );
    });

    it('resolves without returning a value', async () => {
      pool.query.mockResolvedValue({ rowCount: 0 });

      const result = await service.clearHistoryItem(1, 'ghost-content');

      expect(result).toBeUndefined();
    });
  });
});
