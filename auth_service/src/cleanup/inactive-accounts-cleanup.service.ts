import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

export interface InactiveAccountCleanupResult {
  reviewedAccounts: number;
  deletedAccounts: number;
  deletedAccountIds: string[];
  inactivityDays: number;
  executedAt: string;
}

interface DeletedAccountRow {
  id: string;
}

@Injectable()
export class InactiveAccountsCleanupService {
  constructor(private readonly dataSource: DataSource) {}

  async run(inactivityDays: number): Promise<InactiveAccountCleanupResult> {
    this.assertValidInactivityDays(inactivityDays);

    const executedAt = new Date().toISOString();
    const result = await this.dataSource.transaction(async (manager) => {
      const reviewedRows = await manager.query(`
        SELECT COUNT(*)::int AS count
        FROM accounts
        WHERE status = 'ACTIVE'
      `);

      const deletedRows = (await manager.query(
        `
        WITH last_login AS (
          SELECT account_id, MAX(created_at) AS last_login_at
          FROM sessions
          GROUP BY account_id
        ),
        candidates AS (
          SELECT
            a.id,
            COALESCE(last_login.last_login_at, a.created_at) AS last_activity_at
          FROM accounts a
          LEFT JOIN last_login ON last_login.account_id = a.id
          WHERE a.status = 'ACTIVE'
            AND COALESCE(last_login.last_login_at, a.created_at) < NOW() - ($1::int * INTERVAL '1 day')
        ),
        updated_accounts AS (
          UPDATE accounts a
          SET status = 'DELETED', updated_at = NOW()
          FROM candidates c
          WHERE a.id = c.id
          RETURNING a.id
        ),
        updated_profiles AS (
          UPDATE profiles p
          SET active = false, deleted_at = NOW()
          WHERE p.account_id IN (SELECT id FROM updated_accounts)
            AND p.deleted_at IS NULL
          RETURNING p.id
        ),
        revoked_sessions AS (
          UPDATE sessions s
          SET revoked_at = NOW()
          WHERE s.account_id IN (SELECT id FROM updated_accounts)
            AND s.revoked_at IS NULL
          RETURNING s.id
        )
        SELECT id::text FROM updated_accounts
        `,
        [inactivityDays],
      )) as DeletedAccountRow[];

      return {
        reviewedAccounts: Number(reviewedRows[0]?.count ?? 0),
        deletedAccountIds: deletedRows.map((row) => row.id),
      };
    });

    const cleanupResult: InactiveAccountCleanupResult = {
      inactivityDays,
      reviewedAccounts: result.reviewedAccounts,
      deletedAccounts: result.deletedAccountIds.length,
      deletedAccountIds: result.deletedAccountIds,
      executedAt,
    };

    console.log(
      JSON.stringify({
        event: 'inactive_accounts_cleanup_completed',
        service: 'auth_service',
        ...cleanupResult,
      }),
    );

    return cleanupResult;
  }

  private assertValidInactivityDays(inactivityDays: number): void {
    if (!Number.isInteger(inactivityDays) || inactivityDays <= 0) {
      throw new Error('INACTIVITY_DAYS must be a positive integer');
    }
  }
}
