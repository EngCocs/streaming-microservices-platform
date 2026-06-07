import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

@Injectable()
export class NotificationService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async insertIncomingEvent(
    eventType: string,
    userId: number,
    email: string,
    payload: Record<string, unknown>,
  ): Promise<void> {
    await this.pool.query(
      `INSERT INTO incoming_events (event_type, user_id, email, payload)
       VALUES ($1, $2, $3, $4)`,
      [eventType, userId, email, JSON.stringify(payload)],
    );
  }

  async getPendingEvents(limit = 50) {
    const result = await this.pool.query(
      `SELECT * FROM v_pending_notifications ORDER BY created_at ASC LIMIT $1`,
      [limit],
    );
    return result.rows;
  }

  async markSent(eventId: number): Promise<void> {
    await this.pool.query(
      `UPDATE notification_events SET status = 'sent' WHERE id = $1`,
      [eventId],
    );
    await this.pool.query(
      `INSERT INTO notification_log (event_id, event_type, email, status)
       SELECT id, event_type, email, 'sent' FROM notification_events WHERE id = $1`,
      [eventId],
    );
  }

  async markFailed(eventId: number, errorDetail: string): Promise<void> {
    await this.pool.query(
      `UPDATE notification_events SET status = 'failed' WHERE id = $1`,
      [eventId],
    );
    await this.pool.query(
      `INSERT INTO notification_log (event_id, event_type, email, status, error_detail)
       SELECT id, event_type, email, 'failed', $2 FROM notification_events WHERE id = $1`,
      [eventId, errorDetail],
    );
  }

  async getLog(filters: { email?: string; eventType?: string; status?: string }) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (filters.email) {
      conditions.push(`email = $${idx++}`);
      params.push(filters.email);
    }
    if (filters.eventType) {
      conditions.push(`event_type = $${idx++}`);
      params.push(filters.eventType);
    }
    if (filters.status) {
      conditions.push(`status = $${idx++}`);
      params.push(filters.status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await this.pool.query(
      `SELECT id, event_type, email, status, error_detail, logged_at
       FROM notification_log ${where}
       ORDER BY logged_at DESC
       LIMIT 200`,
      params,
    );
    return result.rows;
  }
}
