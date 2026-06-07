import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PlaybackService } from './playback.service';

@Controller()
export class PlaybackController {
  constructor(private readonly playbackService: PlaybackService) {}

  @GrpcMethod('PlaybackService', 'SaveProgress')
  async saveProgress(data: {
    profile_id: number;
    content_id: number;
    content_type: string;
    minute_stopped: number;
    season: number;
    episode: number;
  }) {
    await this.playbackService.saveProgress(
      data.profile_id,
      data.content_id,
      data.content_type,
      data.minute_stopped,
      data.season || null,
      data.episode || null,
    );
    return { success: true };
  }

  @GrpcMethod('PlaybackService', 'GetResumePoint')
  async getResumePoint(data: { profile_id: number; content_id: number }) {
    const row = await this.playbackService.getResumePoint(
      data.profile_id,
      data.content_id,
    );
    return {
      minute_stopped: row.minute_stopped ?? 0,
      season: row.season ?? 0,
      episode: row.episode ?? 0,
      content_type: row.content_type ?? '',
    };
  }

  @GrpcMethod('PlaybackService', 'GetRecentPlayback')
  async getRecentPlayback(data: { profile_id: number }) {
    const rows = await this.playbackService.getRecentPlayback(data.profile_id);
    return {
      items: rows.map((r) => ({
        content_id: r.content_id,
        content_type: r.content_type,
        minute_stopped: r.minute_stopped,
        season: r.season ?? 0,
        episode: r.episode ?? 0,
        updated_at: r.updated_at?.toISOString() ?? '',
      })),
    };
  }

  @GrpcMethod('PlaybackService', 'ClearHistoryItem')
  async clearHistoryItem(data: { profile_id: number; content_id: number }) {
    await this.playbackService.clearHistoryItem(data.profile_id, data.content_id);
    return { success: true };
  }
}
