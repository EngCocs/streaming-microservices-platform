import { NotificationService } from './notification.service';

function makePool() {
  return { query: jest.fn() };
}

describe('NotificationService', () => {
  let service: NotificationService;
  let pool: ReturnType<typeof makePool>;

  beforeEach(() => {
    pool = makePool();
    service = new NotificationService(pool as never);
  });

  // ──────────────────────────────── insertIncomingEvent ────────────────────

  describe('insertIncomingEvent', () => {
    it('inserts a row into incoming_events with JSON payload', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });
      const payload = { name: 'Ana' };

      await service.insertIncomingEvent('registro', 1, 'ana@example.com', payload);

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO incoming_events'),
        ['registro', 1, 'ana@example.com', JSON.stringify(payload)],
      );
    });

    it('serializes complex payloads to JSON', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });
      const payload = { plan_name: 'Premium', amount: 99, currency: 'GTQ', date: '2026-06-17' };

      await service.insertIncomingEvent('compra', 5, 'user@example.com', payload);

      const [, params] = pool.query.mock.calls[0];
      expect(JSON.parse(params[3] as string)).toEqual(payload);
    });
  });

  // ──────────────────────────────── getPendingEvents ───────────────────────

  describe('getPendingEvents', () => {
    it('returns rows from pending notifications view', async () => {
      const rows = [{ id: 1, event_type: 'registro', email: 'a@b.com' }];
      pool.query.mockResolvedValue({ rows });

      const result = await service.getPendingEvents();

      expect(result).toEqual(rows);
    });

    it('queries v_pending_notifications with default limit 50', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getPendingEvents();

      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('v_pending_notifications'),
        [50],
      );
    });

    it('accepts a custom limit', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getPendingEvents(10);

      expect(pool.query).toHaveBeenCalledWith(expect.any(String), [10]);
    });

    it('returns empty array when no pending events exist', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      const result = await service.getPendingEvents();

      expect(result).toEqual([]);
    });
  });

  // ──────────────────────────────── markSent ───────────────────────────────

  describe('markSent', () => {
    it('updates status to sent and inserts log record', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await service.markSent(42);

      expect(pool.query).toHaveBeenCalledTimes(2);
      const firstCall = pool.query.mock.calls[0];
      const secondCall = pool.query.mock.calls[1];
      expect(firstCall[0]).toContain("status = 'sent'");
      expect(firstCall[1]).toEqual([42]);
      expect(secondCall[0]).toContain('INSERT INTO notification_log');
    });
  });

  // ──────────────────────────────── markFailed ─────────────────────────────

  describe('markFailed', () => {
    it('updates status to failed and inserts log record with error detail', async () => {
      pool.query.mockResolvedValue({ rowCount: 1 });

      await service.markFailed(7, 'SMTP connection refused');

      expect(pool.query).toHaveBeenCalledTimes(2);
      const firstCall = pool.query.mock.calls[0];
      const secondCall = pool.query.mock.calls[1];
      expect(firstCall[0]).toContain("status = 'failed'");
      expect(firstCall[1]).toEqual([7]);
      expect(secondCall[1]).toContain('SMTP connection refused');
    });
  });

  // ──────────────────────────────── getLog ─────────────────────────────────

  describe('getLog', () => {
    it('returns all log entries when no filters are provided', async () => {
      const rows = [{ id: 1, event_type: 'registro', email: 'a@b.com', status: 'sent' }];
      pool.query.mockResolvedValue({ rows });

      const result = await service.getLog({});

      expect(result).toEqual(rows);
      const [sql, params] = pool.query.mock.calls[0];
      expect(sql).not.toContain('WHERE');
      expect(params).toHaveLength(0);
    });

    it('adds WHERE clause when email filter is provided', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getLog({ email: 'user@example.com' });

      const [sql, params] = pool.query.mock.calls[0];
      expect(sql).toContain('WHERE');
      expect(params).toContain('user@example.com');
    });

    it('adds filter for event_type', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getLog({ eventType: 'compra' });

      const [sql, params] = pool.query.mock.calls[0];
      expect(sql).toContain('event_type');
      expect(params).toContain('compra');
    });

    it('adds filter for status', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getLog({ status: 'failed' });

      const [, params] = pool.query.mock.calls[0];
      expect(params).toContain('failed');
    });

    it('adds filter for userId', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getLog({ userId: 3 });

      const [sql, params] = pool.query.mock.calls[0];
      expect(sql).toContain('user_id');
      expect(params).toContain(3);
    });

    it('combines multiple filters with AND', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await service.getLog({ email: 'a@b.com', status: 'sent', eventType: 'registro' });

      const [sql] = pool.query.mock.calls[0];
      expect(sql).toContain('AND');
    });
  });
});
