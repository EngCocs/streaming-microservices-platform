import { InactiveAccountsCleanupService } from './inactive-accounts-cleanup.service';

describe('InactiveAccountsCleanupService', () => {
  let service: InactiveAccountsCleanupService;
  let dataSource: { transaction: jest.Mock };
  let manager: { query: jest.Mock };
  let consoleLogSpy: jest.SpyInstance;

  beforeEach(() => {
    manager = { query: jest.fn() };
    dataSource = {
      transaction: jest.fn((callback) => callback(manager)),
    };
    service = new InactiveAccountsCleanupService(dataSource as never);
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
  });

  it('marks inactive accounts as deleted and emits an audit log', async () => {
    manager.query
      .mockResolvedValueOnce([{ count: 3 }])
      .mockResolvedValueOnce([{ id: '2' }, { id: '3' }]);

    const result = await service.run(30);

    expect(dataSource.transaction).toHaveBeenCalledTimes(1);
    expect(manager.query).toHaveBeenCalledTimes(2);
    expect(manager.query.mock.calls[1][1]).toEqual([30]);
    expect(manager.query.mock.calls[1][0]).toContain("SET status = 'DELETED'");
    expect(manager.query.mock.calls[1][0]).toContain('SET active = false, deleted_at = NOW()');
    expect(manager.query.mock.calls[1][0]).toContain('SET revoked_at = NOW()');

    expect(result).toEqual(
      expect.objectContaining({
        inactivityDays: 30,
        reviewedAccounts: 3,
        deletedAccounts: 2,
        deletedAccountIds: ['2', '3'],
      }),
    );

    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('inactive_accounts_cleanup_completed'),
    );
  });

  it('returns zero deleted accounts when no account is inactive', async () => {
    manager.query.mockResolvedValueOnce([{ count: 1 }]).mockResolvedValueOnce([]);

    const result = await service.run(30);

    expect(result.deletedAccounts).toBe(0);
    expect(result.deletedAccountIds).toEqual([]);
    expect(result.reviewedAccounts).toBe(1);
  });

  it('rejects invalid inactivity days', async () => {
    await expect(service.run(0)).rejects.toThrow('INACTIVITY_DAYS must be a positive integer');
    await expect(service.run(1.5)).rejects.toThrow('INACTIVITY_DAYS must be a positive integer');
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });
});
