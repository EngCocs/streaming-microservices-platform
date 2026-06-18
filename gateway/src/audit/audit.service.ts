import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { Pool, PoolConfig } from 'pg';

export interface AuditRow {
  id: string;
  user_id: string;
  action: string;
  table_name: string;
  occurred_at: string;
  record_id: string | null;
  changed_fields: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  diff_new_values: Record<string, unknown> | null;
}

export interface AuditFilters {
  table_name?: string;
  action?: string;
  user_id?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

const VIEW_QUERY = `
  SELECT
    id,
    COALESCE(user_id, 'system')                                     AS user_id,
    action,
    table_name,
    TO_CHAR(created_at AT TIME ZONE 'America/Guatemala',
            'YYYY-MM-DD HH24:MI:SS')                               AS occurred_at,
    COALESCE(new_data->>'id', old_data->>'id')                      AS record_id,
    CASE
      WHEN action = 'INSERT' THEN 'Registro creado'
      WHEN action = 'DELETE' THEN 'Registro eliminado'
      WHEN action = 'UPDATE' THEN (
        SELECT string_agg(n.key, ', ')
        FROM jsonb_each_text(new_data) n
        JOIN jsonb_each_text(old_data) o USING (key)
        WHERE n.value IS DISTINCT FROM o.value
      )
      ELSE action
    END                                                              AS changed_fields,
    old_data,
    new_data,
    NULL::jsonb                                                      AS diff_new_values
  FROM audit_logs
  WHERE ($1::text IS NULL OR table_name = $1)
    AND ($2::text IS NULL OR action     = $2)
    AND ($3::text IS NULL OR user_id    = $3)
    AND ($4::timestamptz IS NULL OR created_at >= $4::timestamptz)
    AND ($5::timestamptz IS NULL OR created_at <= $5::timestamptz)
  ORDER BY created_at DESC
  LIMIT  $6
  OFFSET $7
`;

function buildPool(connStr: string): Pool {
  const cfg: PoolConfig = { connectionString: connStr, max: 3 };
  return new Pool(cfg);
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  private readonly authPool: Pool;

  private readonly catalogPool: Pool;

  constructor() {
    const base = process.env.AUDIT_DB_BASE_URL ?? 'postgresql://postgres:postgres@db_server:5432';
    this.authPool = buildPool(`${base}/db_auth`);
    this.catalogPool = buildPool(`${base}/db_catalog`);
  }

  async findAll(filters: AuditFilters): Promise<AuditRow[]> {
    const params = [
      filters.table_name ?? null,
      filters.action ?? null,
      filters.user_id ?? null,
      filters.from ?? null,
      filters.to ?? null,
      filters.limit ?? 500,
      filters.offset ?? 0,
    ];

    const [authRows, catalogRows] = await Promise.all([
      this.query(this.authPool, params),
      this.query(this.catalogPool, params),
    ]);

    return [...authRows, ...catalogRows].sort(
      (a, b) => (b.occurred_at > a.occurred_at ? 1 : -1),
    );
  }

  private async query(pool: Pool, params: unknown[]): Promise<AuditRow[]> {
    const client = await pool.connect();
    try {
      const result = await client.query<AuditRow>(VIEW_QUERY, params);
      return result.rows;
    } catch (err) {
      this.logger.error('Error querying audit_logs', err);
      return [];
    } finally {
      client.release();
    }
  }

  async onModuleDestroy() {
    await Promise.all([this.authPool.end(), this.catalogPool.end()]);
  }
}
