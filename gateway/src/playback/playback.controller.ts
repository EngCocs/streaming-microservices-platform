import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Inject, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { AUTH_CLIENT, CATALOG_CLIENT, PLAYBACK_CLIENT } from '../grpc/grpc-clients.module';

interface PlaybackGrpcService {
  saveProgress(request: any): Observable<any>;
  getResumePoint(request: any): Observable<any>;
  getRecentPlayback(request: any): Observable<any>;
  clearHistoryItem(request: any): Observable<any>;
}

interface CatalogGrpcService {
  getContentDetail(request: any): Observable<any>;
}

interface ProfileGrpcService {
  getProfileRestrictions(request: any): Observable<any>;
  validateParentalPin(request: any): Observable<any>;
}

@Controller('playback')
@ApiTags('Playback')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
export class PlaybackController {
  private playbackService: PlaybackGrpcService;
  private catalogService: CatalogGrpcService;
  private profileService: ProfileGrpcService;

  constructor(
    @Inject(PLAYBACK_CLIENT) private readonly playbackClient: ClientGrpc,
    @Inject(CATALOG_CLIENT) private readonly catalogClient: ClientGrpc,
    @Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.playbackService = this.playbackClient.getService<PlaybackGrpcService>('PlaybackService');
    this.catalogService = this.catalogClient.getService<CatalogGrpcService>('CatalogRatingService');
    this.profileService = this.authClient.getService<ProfileGrpcService>('ProfileService');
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
        secondStopped: 2700,
        season: 0,
        episode: 0,
      },
    },
  })
  async saveProgress(@Body() body: any, @Req() req: any) {
    const profileId = this.profileId(req, body);
    const contentId = this.contentId(body.contentId);
    const parentalContext = await this.ensureParentalAccess(req, profileId, contentId, body.parentalPin ?? body.pin);
    const minuteStopped = Number(body.minuteStopped ?? body.minute_stopped ?? 0);
    const rawSecondStopped = body.secondStopped ?? body.second_stopped;
    const secondStopped = rawSecondStopped === undefined || rawSecondStopped === null
      ? minuteStopped * 60
      : Number(rawSecondStopped);

    return callGrpc(this.playbackService.saveProgress({
      profileId,
      contentId,
      contentType: body.contentType,
      minuteStopped,
      secondStopped,
      season: Number(body.season ?? 0),
      episode: Number(body.episode ?? 0),
      accountId: Number(req.user.accountId),
      ...parentalContext,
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
    const value =
      body?.profileId ?? body?.profile_id ??
      query?.profileId ?? query?.profile_id ??
      req.headers['x-profile-id'] ??
      req.user?.profileId ?? req.user?.profile_id;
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

  private async ensureParentalAccess(req: any, profileId: number, contentId: string, parentalPin?: string): Promise<Record<string, unknown>> {
    const restrictions = await callGrpc(this.profileService.getProfileRestrictions({
      accountId: String(req.user.accountId),
      profileId: String(profileId),
    }));

    const baseContext = {
      isChildProfile: Boolean(restrictions?.isChild),
      maxAllowedRating: String(restrictions?.maxAllowedRating ?? restrictions?.max_allowed_rating ?? 'ALL'),
      parentalPinValidated: false,
    };

    if (!restrictions?.parentalControlEnabled || !restrictions?.isChild) {
      return baseContext;
    }

    const detail = await callGrpc(this.catalogService.getContentDetail({ contentId }));
    const contentRating = this.ratingLevel(detail?.ageRating ?? detail?.age_rating);
    const allowedRating = this.ratingLevel(restrictions.maxAllowedRating ?? restrictions.max_allowed_rating);
    const contentAgeRating = String(detail?.ageRating ?? detail?.age_rating ?? 'ALL');

    if (contentRating <= allowedRating) {
      return { ...baseContext, contentAgeRating };
    }

    if (!parentalPin) {
      throw new ForbiddenException('Parental PIN is required for this content');
    }

    const validation = await callGrpc(this.profileService.validateParentalPin({
      accountId: String(req.user.accountId),
      profileId: String(profileId),
      parentalPin: String(parentalPin),
    }));

    if (!validation?.valid) {
      throw new ForbiddenException('Invalid parental PIN');
    }

    return { ...baseContext, contentAgeRating, parentalPinValidated: true };
  }

  private ratingLevel(value: unknown): number {
    const normalized = String(value ?? 'ALL').trim().toUpperCase().replace('-', '');
    if (normalized === 'R') return 2;
    if (normalized === 'PG13') return 1;
    return 0;
  }
}
