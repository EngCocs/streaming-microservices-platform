import { Inject, Injectable } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

@Injectable()
export class PlaybackService {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async saveProgress(
    profileId: number,
    contentId: number,
    contentType: string,
    minuteStopped: number,
    season: number | null,
    episode: number | null,
  ): Promise<void> {
    await this.pool.query('CALL sp_save_progress($1, $2, $3, $4, $5, $6)', [
      profileId,
      contentId,
      contentType,
      minuteStopped,
      season || null,
      episode || null,
    ]);
  }

  async getResumePoint(profileId: number, contentId: number) {
    const result = await this.pool.query(
      `SELECT minute_stopped, season, episode, content_type
       FROM playback_history
       WHERE profile_id = $1 AND content_id = $2`,
      [profileId, contentId],
    );
    if (result.rows.length === 0) {
      return { minute_stopped: 0, season: 0, episode: 0, content_type: '' };
    }
    return result.rows[0];
  }

  async getRecentPlayback(profileId: number) {
    const result = await this.pool.query(
      `SELECT content_id, content_type, minute_stopped, season, episode, updated_at
       FROM v_continue_watching
       WHERE profile_id = $1
       ORDER BY updated_at DESC
       LIMIT 20`,
      [profileId],
    );
    return result.rows;
  }

  async clearHistoryItem(profileId: number, contentId: number): Promise<void> {
    await this.pool.query(
      'DELETE FROM playback_history WHERE profile_id = $1 AND content_id = $2',
      [profileId, contentId],
    );
  }
}
