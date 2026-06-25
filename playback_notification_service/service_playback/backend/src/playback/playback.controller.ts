import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { PlaybackService } from './playback.service';

@Controller()
export class PlaybackController {
  constructor(private readonly playbackService: PlaybackService) {}

  @GrpcMethod('PlaybackService', 'SaveProgress')
  async saveProgress(data: {
    profile_id?: number;
    profileId?: number;
    content_id?: string;
    contentId?: string;
    content_type?: string;
    contentType?: string;
    minute_stopped?: number;
    minuteStopped?: number;
    season: number;
    episode: number;
    account_id?: number;
    accountId?: number;
    is_child_profile?: boolean;
    isChildProfile?: boolean;
    content_age_rating?: string;
    contentAgeRating?: string;
    max_allowed_rating?: string;
    maxAllowedRating?: string;
    parental_pin_validated?: boolean;
    parentalPinValidated?: boolean;
  }) {
    await this.playbackService.saveProgress(
      data.profile_id ?? data.profileId ?? 0,
      data.content_id ?? data.contentId ?? '',
      data.content_type ?? data.contentType ?? '',
      data.minute_stopped ?? data.minuteStopped ?? 0,
      data.season || null,
      data.episode || null,
    );
    return { success: true };
  }

  @GrpcMethod('PlaybackService', 'GetResumePoint')
  async getResumePoint(data: { profile_id?: number; profileId?: number; content_id?: string; contentId?: string }) {
    const row = await this.playbackService.getResumePoint(
      data.profile_id ?? data.profileId ?? 0,
      data.content_id ?? data.contentId ?? '',
    );
    return {
      minuteStopped: row.minute_stopped ?? 0,
      season: row.season ?? 0,
      episode: row.episode ?? 0,
      contentType: row.content_type ?? '',
    };
  }

  @GrpcMethod('PlaybackService', 'GetRecentPlayback')
  async getRecentPlayback(data: { profile_id?: number; profileId?: number }) {
    const rows = await this.playbackService.getRecentPlayback(data.profile_id ?? data.profileId ?? 0);
    return {
      items: rows.map((r) => ({
        contentId: r.content_id,
        contentType: r.content_type,
        minuteStopped: r.minute_stopped,
        season: r.season ?? 0,
        episode: r.episode ?? 0,
        updatedAt: r.updated_at?.toISOString() ?? '',
      })),
    };
  }

  @GrpcMethod('PlaybackService', 'ClearHistoryItem')
  async clearHistoryItem(data: { profile_id?: number; profileId?: number; content_id?: string; contentId?: string }) {
    await this.playbackService.clearHistoryItem(
      data.profile_id ?? data.profileId ?? 0,
      data.content_id ?? data.contentId ?? '',
    );
    return { success: true };
  }
}
