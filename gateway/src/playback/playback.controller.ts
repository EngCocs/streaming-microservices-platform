import { BadRequestException, Body, Controller, Delete, Get, Inject, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { PLAYBACK_CLIENT } from '../grpc/grpc-clients.module';

interface PlaybackGrpcService {
  saveProgress(request: any): Observable<any>;
  getResumePoint(request: any): Observable<any>;
  getRecentPlayback(request: any): Observable<any>;
  clearHistoryItem(request: any): Observable<any>;
}

@Controller('playback')
@ApiTags('Playback')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
export class PlaybackController {
  private playbackService: PlaybackGrpcService;

  constructor(@Inject(PLAYBACK_CLIENT) private readonly playbackClient: ClientGrpc) {}

  onModuleInit() {
    this.playbackService = this.playbackClient.getService<PlaybackGrpcService>('PlaybackService');
  }

  @Post('progress')
  @ApiOperation({ summary: 'Guardar progreso de reproduccion' })
  @ApiBody({
    schema: {
      example: {
        profileId: 1,
        contentId: '44444444-4444-4444-4444-444444444401',
        contentType: 'movie',
        minuteStopped: 45,
        season: 0,
        episode: 0,
      },
    },
  })
  saveProgress(@Body() body: any, @Req() req: any) {
    return callGrpc(this.playbackService.saveProgress({
      profileId: this.profileId(req, body),
      contentId: this.contentId(body.contentId),
      contentType: body.contentType,
      minuteStopped: Number(body.minuteStopped ?? body.minute_stopped ?? 0),
      season: Number(body.season ?? 0),
      episode: Number(body.episode ?? 0),
    }));
  }

  @Get('resume/:contentId')
  @ApiOperation({ summary: 'Obtener punto de reanudacion' })
  @ApiParam({ name: 'contentId', example: '44444444-4444-4444-4444-444444444401' })
  getResume(@Param('contentId') contentId: string, @Body() body: any, @Query() query: any, @Req() req: any) {
    return callGrpc(this.playbackService.getResumePoint({
      profileId: this.profileId(req, body, query),
      contentId: this.contentId(contentId),
    }));
  }

  @Get('recent')
  @ApiOperation({ summary: 'Obtener historial reciente del perfil' })
  getRecent(@Body() body: any, @Query() query: any, @Req() req: any) {
    const rawValue =
      body?.profileId ?? body?.profile_id ??
      query?.profileId ?? query?.profile_id ??
      req.headers['x-profile-id'];
    const profileId = Number(rawValue);

    // Si no se envió profileId válido, devolver lista vacía en lugar de 400
    if (!Number.isInteger(profileId) || profileId <= 0) {
      return { items: [] };
    }

    return callGrpc(this.playbackService.getRecentPlayback({ profileId }));
  }

  @Delete(':contentId')
  @ApiOperation({ summary: 'Eliminar item del historial' })
  @ApiParam({ name: 'contentId', example: '44444444-4444-4444-4444-444444444401' })
  clear(@Param('contentId') contentId: string, @Body() body: any, @Query() query: any, @Req() req: any) {
    return callGrpc(this.playbackService.clearHistoryItem({
      profileId: this.profileId(req, body, query),
      contentId: this.contentId(contentId),
    }));
  }

  private profileId(req: any, body: any, query?: any): number {
    const value = body?.profileId ?? body?.profile_id ?? query?.profileId ?? query?.profile_id ?? req.headers['x-profile-id'];
    const profileId = Number(value);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      throw new BadRequestException('profileId must be a positive integer');
    }
    return profileId;
  }

  private contentId(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new BadRequestException('contentId is required');
    }
    return value.trim();
  }
}
