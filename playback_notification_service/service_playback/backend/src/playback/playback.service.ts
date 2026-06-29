import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import { Pool } from 'pg';
import { PG_POOL } from '../database/database.module';

@Injectable()
export class PlaybackService implements OnModuleInit {
  private schemaReady?: Promise<void>;

  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onModuleInit(): Promise<void> {
    await this.ensureSecondStoppedSchema();
  }

  async saveProgress(
    profileId: number,
    contentId: string,
    contentType: string,
    minuteStopped: number,
    season: number | null,
    episode: number | null,
    secondStopped: number | null,
  ): Promise<void> {
    await this.ensureSecondStoppedSchema();

    const savedSecond = secondStopped ?? minuteStopped * 60;
    const savedMinute = Math.max(minuteStopped, Math.floor(savedSecond / 60));
    const savedSeason = season || null;
    const savedEpisode = episode || null;

    await this.pool.query(
      `INSERT INTO playback_history (
         profile_id,
         content_id,
         content_type,
         minute_stopped,
         second_stopped,
         season,
         episode,
         updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (profile_id, content_id)
       DO UPDATE SET
         content_type = EXCLUDED.content_type,
         minute_stopped = EXCLUDED.minute_stopped,
         second_stopped = EXCLUDED.second_stopped,
         season = EXCLUDED.season,
         episode = EXCLUDED.episode,
         updated_at = NOW()`,
      [
        profileId,
        contentId,
        contentType,
        savedMinute,
        savedSecond,
        savedSeason,
        savedEpisode,
      ],
    );
  }

  async getResumePoint(profileId: number, contentId: string) {
    await this.ensureSecondStoppedSchema();

    const result = await this.pool.query(
      `SELECT minute_stopped, second_stopped, season, episode, content_type
       FROM playback_history
       WHERE profile_id = $1 AND content_id = $2`,
      [profileId, contentId],
    );
    if (result.rows.length === 0) {
      return { minute_stopped: 0, second_stopped: 0, season: 0, episode: 0, content_type: '' };
    }
    return result.rows[0];
  }

  async getRecentPlayback(profileId: number) {
    await this.ensureSecondStoppedSchema();

    const result = await this.pool.query(
      `SELECT content_id, content_type, minute_stopped, second_stopped, season, episode, updated_at
       FROM v_continue_watching
       WHERE profile_id = $1
       ORDER BY updated_at DESC
       LIMIT 20`,
      [profileId],
    );
    return result.rows;
  }

  async clearHistoryItem(profileId: number, contentId: string): Promise<void> {
    await this.pool.query(
      'DELETE FROM playback_history WHERE profile_id = $1 AND content_id = $2',
      [profileId, contentId],
    );
  }

  private ensureSecondStoppedSchema(): Promise<void> {
    this.schemaReady ??= this.applySecondStoppedSchema();
    return this.schemaReady;
  }

  private async applySecondStoppedSchema(): Promise<void> {
    if (await this.hasSecondStoppedSchema()) return;

    try {
      await this.pool.query(`
        ALTER TABLE playback_history
          ADD COLUMN IF NOT EXISTS second_stopped INT NOT NULL DEFAULT 0;

        UPDATE playback_history
        SET second_stopped = minute_stopped * 60
        WHERE second_stopped = 0 AND minute_stopped > 0;

        DROP VIEW IF EXISTS v_continue_watching;

        CREATE OR REPLACE VIEW v_continue_watching AS
        SELECT
          profile_id,
          content_id,
          content_type,
          season,
          episode,
          minute_stopped,
          second_stopped,
          updated_at
        FROM playback_history
        WHERE second_stopped > 0 OR minute_stopped > 0;
      `);
    } catch (error) {
      if ((error as { code?: string }).code === '42501' && await this.hasSecondStoppedSchema()) {
        return;
      }
      throw error;
    }
  }

  private async hasSecondStoppedSchema(): Promise<boolean> {
    const result = await this.pool.query(
      `SELECT
         EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_schema = 'public'
             AND table_name = 'playback_history'
             AND column_name = 'second_stopped'
         ) AS has_column,
         EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_schema = 'public'
             AND table_name = 'v_continue_watching'
             AND column_name = 'second_stopped'
         ) AS has_view_column`,
    );
    return Boolean(result.rows[0]?.has_column && result.rows[0]?.has_view_column);
  }
}
