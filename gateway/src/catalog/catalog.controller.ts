import { BadRequestException, Body, Controller, Delete, Get, Inject, Param, Patch, Post, Query, Req, UseGuards, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Storage } from '@google-cloud/storage';
import { mkdir, writeFile } from 'fs/promises';
import { extname, join } from 'path';
import { firstValueFrom, Observable } from 'rxjs';
import { AdminGuard, JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { PlanGuard, RequirePremiumDownloadPlan } from '../common/plan.guard';
import { AUTH_CLIENT, CATALOG_CLIENT, NOTIFICATION_CLIENT, PLAYBACK_CLIENT } from '../grpc/grpc-clients.module';

interface CatalogGrpcService {
  listCatalog(request: any): Observable<any>;
  searchContent(request: any): Observable<any>;
  getContentDetail(request: any): Observable<any>;
  rateContent(request: any): Observable<any>;
  getRecommendation(request: any): Observable<any>;
  getPersonalizedRecommendations(request: any): Observable<any>;
  listAdminContent(request: any): Observable<any>;
  getAdminContent(request: any): Observable<any>;
  createContent(request: any): Observable<any>;
  updateContent(request: any): Observable<any>;
  deleteContent(request: any): Observable<any>;
  scheduleContentRelease(request: any): Observable<any>;
}

interface PlaybackGrpcService {
  getRecentPlayback(request: any): Observable<any>;
}

type UploadedFile = {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
};

@Controller()
@ApiTags('Catalog')
export class CatalogController {
  private catalogService: CatalogGrpcService;
  private playbackService: PlaybackGrpcService;
  private profileService: any;
  private authService: any;
  private notificationService: any;
  private storage = new Storage();

  constructor(
    @Inject(CATALOG_CLIENT) private readonly catalogClient: ClientGrpc,
    @Inject(PLAYBACK_CLIENT) private readonly playbackClient: ClientGrpc,
    @Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc,
    @Inject(NOTIFICATION_CLIENT) private readonly notificationClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.catalogService = this.catalogClient.getService<CatalogGrpcService>('CatalogRatingService');
    this.playbackService = this.playbackClient.getService<PlaybackGrpcService>('PlaybackService');
    this.profileService = this.authClient.getService<any>('ProfileService');
    this.authService = this.authClient.getService<any>('AuthService');
    this.notificationService = this.notificationClient.getService<any>('NotificationService');
  }

  private async uploadToGcs(file: UploadedFile, folder: string): Promise<string> {
    if (!file) return '';
    const bucketName = process.env.GCS_MEDIA_BUCKET;
    if (!bucketName) {
      const publicBaseUrl = process.env.GATEWAY_PUBLIC_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      const extension = extname(safeName);
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}${extension || `-${safeName}`}`;
      const relativePath = `${folder}/${fileName}`;
      const uploadDir = join(process.cwd(), 'uploads', folder);

      await mkdir(uploadDir, { recursive: true });
      await writeFile(join(uploadDir, fileName), file.buffer);

      return `${publicBaseUrl}/media/${relativePath}`;
    }

    const bucket = this.storage.bucket(bucketName);
    const fileName = `${folder}/${Date.now()}-${file.originalname.replace(/\s/g, '_')}`;
    const blob = bucket.file(fileName);

    await blob.save(file.buffer, {
      resumable: false,
      contentType: file.mimetype,
    });

    return `https://storage.googleapis.com/${bucketName}/${fileName}`;
  }

  @UseGuards(JwtAuthGuard)
  @Get('catalog')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar catalogo' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 20 })
  @ApiQuery({ name: 'sortOrder', required: false, example: 1, description: '1=title asc, 2=title desc, 3=year desc, 4=recommendation desc' })
  async list(@Query() query: any, @Req() req: any) {
    const result = await callGrpc(this.catalogService.listCatalog({
      pagination: this.pagination(query),
      sortOrder: Number(query.sortOrder ?? 1),
    }));
    return this.filterCatalogForProfile(result, req);
  }

  @UseGuards(JwtAuthGuard)
  @Get('catalog/search')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Buscar contenido por texto/filtros' })
  @ApiQuery({ name: 'q', required: false, example: 'matrix' })
  @ApiQuery({ name: 'category', required: false, example: 'Peliculas' })
  @ApiQuery({ name: 'genre', required: false, example: 'Accion' })
  @ApiQuery({ name: 'contentType', required: false, example: 1, description: '1=movie, 2=series' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 20 })
  @ApiQuery({ name: 'sortOrder', required: false, example: 1 })
  async search(@Query() query: any, @Req() req: any) {
    const result = await callGrpc(this.catalogService.searchContent({
      query: query.q ?? query.query ?? '',
      category: query.category ?? '',
      genre: query.genre ?? '',
      contentType: Number(query.contentType ?? 0),
      pagination: this.pagination(query),
      sortOrder: Number(query.sortOrder ?? 1),
    }));
    return this.filterCatalogForProfile(result, req);
  }

  @UseGuards(JwtAuthGuard)
  @Get('catalog/recommendations/for-you')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Obtener seccion personalizada Recomendados para ti' })
  @ApiQuery({ name: 'profileId', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
  async recommendationsForYou(@Query() query: any, @Req() req: any) {
    const profileId = this.profileId(req, query);
    const recent = await callGrpc(this.playbackService.getRecentPlayback({ profileId: Number(profileId) }));
    const recentContentIds = Array.isArray(recent?.items)
      ? recent.items.map((item) => item.contentId ?? item.content_id).filter(Boolean)
      : [];

    const result = await callGrpc(this.catalogService.getPersonalizedRecommendations({
      profileId: String(profileId),
      recentContentIds,
      limit: Number(query.limit ?? 10),
    }));

    return {
      sectionTitle: 'Recomendados para ti',
      items: result?.items ?? [],
    };
  }

  @Get('catalog/:contentId')
  @ApiOperation({ summary: 'Obtener detalle de contenido' })
  @ApiParam({ name: 'contentId', example: '1' })
  detail(@Param('contentId') contentId: string) {
    return callGrpc(this.catalogService.getContentDetail({ contentId }));
  }

  @Get('catalog/:contentId/recommendation')
  @ApiOperation({ summary: 'Obtener porcentaje de recomendacion' })
  @ApiParam({ name: 'contentId', example: '1' })
  recommendation(@Param('contentId') contentId: string) {
    return callGrpc(this.catalogService.getRecommendation({ contentId }));
  }

  @UseGuards(JwtAuthGuard, PlanGuard)
  @RequirePremiumDownloadPlan()
  @Get('catalog/:contentId/download')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Validar plan y obtener informacion de descarga simulada' })
  @ApiParam({ name: 'contentId', example: '44444444-4444-4444-4444-444444444401' })
  async download(@Param('contentId') contentId: string, @Req() req: any) {
    const detail = await callGrpc(this.catalogService.getContentDetail({ contentId }));
    if (!detail?.videoUrl && !detail?.video_url) {
      throw new BadRequestException('Content does not have a downloadable video URL');
    }

    return {
      allowed: true,
      plan: req.user?.plan,
      contentId: detail.contentId ?? detail.content_id ?? contentId,
      title: detail.title,
      downloadUrl: detail.videoUrl ?? detail.video_url,
      mode: 'simulated-browser-download',
      message: 'Download authorized by subscription plan',
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('catalog/:contentId/rating')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Calificar contenido' })
  rate(@Param('contentId') contentId: string, @Body() body: any, @Req() req: any) {
    const profileId = body.profileId ?? req.headers['x-profile-id'];
    return callGrpc(this.catalogService.rateContent({
      ...body,
      contentId,
      profileId: profileId != null ? String(profileId) : '',
    }));
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('admin/catalog')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: listar contenido sin filtro de visibilidad publica' })
  listAdmin(@Query() query: any) {
    return callGrpc(this.catalogService.listAdminContent({
      pagination: this.pagination(query),
      status: this.contentStatus(query.status),
      contentType: this.contentType(query.contentType ?? query.content_type),
      query: query.q ?? query.query ?? '',
    }));
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Get('admin/catalog/:contentId')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: obtener contenido sin filtro de visibilidad publica' })
  @ApiParam({ name: 'contentId', example: '1' })
  getAdmin(@Param('contentId') contentId: string) {
    return callGrpc(this.catalogService.getAdminContent({ contentId }));
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Post('admin/catalog')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: crear pelicula o serie con archivos' })
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'poster', maxCount: 1 },
    { name: 'video', maxCount: 1 },
  ]))
  async createAdmin(
    @Body() body: any, 
    @Req() req: any, 
    @UploadedFiles() files?: { poster?: UploadedFile[], video?: UploadedFile[] }
  ) {
    let parsedBody = body;
    if (body.data) {
      try { parsedBody = JSON.parse(body.data); } catch (e) {}
    }

    const payload = this.adminContentPayload(parsedBody);

    if (files?.poster?.[0]) {
      payload.posterUrl = await this.uploadToGcs(files.poster[0], 'covers');
    }
    if (files?.video?.[0]) {
      payload.videoUrl = await this.uploadToGcs(files.video[0], 'videos');
    }

    const result = await callGrpc(this.catalogService.createContent({
      ...payload,
      adminUserId: String(req.user.accountId),
    }));

    if (result && payload.status === 2) {
      this.triggerNewContentNotification(result).catch(err => {
        console.error('Failed to trigger auto content release notification:', err);
      });
    }

    return result;
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Patch('admin/catalog/:contentId')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: editar metadatos y/o reemplazar archivos' })
  @ApiParam({ name: 'contentId', example: '1' })
  @UseInterceptors(FileFieldsInterceptor([
    { name: 'poster', maxCount: 1 },
    { name: 'video', maxCount: 1 },
  ]))
  async updateAdmin(
    @Param('contentId') contentId: string, 
    @Body() body: any, 
    @Req() req: any,
    @UploadedFiles() files?: { poster?: UploadedFile[], video?: UploadedFile[] }
  ) {
    let parsedBody = body;
    if (body.data) {
      try { parsedBody = JSON.parse(body.data); } catch (e) {}
    }

    const payload = this.adminContentPayload(parsedBody);

    if (files?.poster?.[0]) {
      payload.posterUrl = await this.uploadToGcs(files.poster[0], 'covers');
    }
    if (files?.video?.[0]) {
      payload.videoUrl = await this.uploadToGcs(files.video[0], 'videos');
    }

    const result = await callGrpc(this.catalogService.updateContent({
      contentId,
      ...payload,
      adminUserId: String(req.user.accountId),
    }));

    if (result && payload.status === 2) {
      this.triggerNewContentNotification(result).catch(err => {
        console.error('Failed to trigger auto content update notification:', err);
      });
    }

    return result;
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Delete('admin/catalog/:contentId')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: eliminar logicamente contenido' })
  @ApiParam({ name: 'contentId', example: '1' })
  deleteAdmin(@Param('contentId') contentId: string, @Req() req: any) {
    return callGrpc(this.catalogService.deleteContent({
      contentId,
      adminUserId: String(req.user.accountId),
    }));
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Patch('admin/catalog/:contentId/schedule')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: programar fecha de visibilidad publica' })
  @ApiParam({ name: 'contentId', example: '1' })
  scheduleAdmin(@Param('contentId') contentId: string, @Body() body: any, @Req() req: any) {
    return callGrpc(this.catalogService.scheduleContentRelease({
      contentId,
      publishedAt: body.publishedAt ?? body.published_at,
      adminUserId: String(req.user.accountId),
    }));
  }

  private pagination(query: any) {
    return {
      page: Number(query.page ?? 1),
      pageSize: Number(query.pageSize ?? query.page_size ?? 20),
    };
  }

  private adminContentPayload(body: any) {
    return {
      title: body.title ?? '',
      slug: body.slug ?? '',
      description: body.description ?? '',
      contentType: this.contentType(body.contentType ?? body.content_type),
      releaseYear: this.optionalNumber(body.releaseYear ?? body.release_year),
      durationMinutes: this.optionalNumber(body.durationMinutes ?? body.duration_minutes),
      ageRating: this.ageRating(body.ageRating ?? body.age_rating),
      posterUrl: body.posterUrl ?? body.poster_url ?? '',
      videoUrl: body.videoUrl ?? body.video_url ?? '',
      status: this.contentStatus(body.status),
      publishedAt: body.publishedAt ?? body.published_at ?? '',
      categories: this.stringList(body.categories),
      genres: this.stringList(body.genres),
      cast: this.castList(body.cast),
      seasons: this.seasonList(body.seasons),
    };
  }

  private contentType(value: any): number {
    if (typeof value === 'number') return value;
    const normalized = String(value ?? '').trim().toUpperCase();
    if (normalized === 'MOVIE' || normalized === 'CONTENT_TYPE_MOVIE') return 1;
    if (normalized === 'SERIES' || normalized === 'CONTENT_TYPE_SERIES') return 2;
    return Number(value ?? 0) || 0;
  }

  private contentStatus(value: any): number {
    if (typeof value === 'number') return value;
    const normalized = String(value ?? '').trim().toUpperCase();
    if (normalized === 'DRAFT' || normalized === 'CONTENT_STATUS_DRAFT') return 1;
    if (normalized === 'PUBLISHED' || normalized === 'CONTENT_STATUS_PUBLISHED') return 2;
    if (normalized === 'UNAVAILABLE' || normalized === 'CONTENT_STATUS_UNAVAILABLE') return 3;
    if (normalized === 'ARCHIVED' || normalized === 'CONTENT_STATUS_ARCHIVED') return 4;
    return Number(value ?? 0) || 0;
  }

  private optionalNumber(value: any): number {
    if (value === undefined || value === null || value === '') return 0;
    return Number(value);
  }

  private profileId(req: any, query?: any): number {
    const value = query?.profileId ?? query?.profile_id ?? req.headers['x-profile-id'] ?? req.user?.profileId;
    const profileId = Number(value);
    if (!Number.isInteger(profileId) || profileId <= 0) {
      throw new BadRequestException('profileId must be a positive integer');
    }
    return profileId;
  }

  private ageRating(value: any): string {
    const normalized = String(value ?? '').trim().toUpperCase();
    const compact = normalized.replace(/\s+/g, ' ').replace('-', '');
    if (!compact || ['ALL', 'G', 'PG', 'ATP', 'TODO PUBLICO', 'APTA PARA TODO PUBLICO'].includes(compact)) return 'ALL';
    if (['PG13', '13', '+13'].includes(compact)) return 'PG13';
    if (['R', '18', '+18'].includes(compact)) return 'R';
    return normalized;
  }

  private stringList(value: any): string[] {
    if (Array.isArray(value)) return value.map((item) => String(item ?? '').trim()).filter(Boolean);
    if (typeof value === 'string') return value.split(',').map((item) => item.trim()).filter(Boolean);
    return [];
  }

  private castList(value: any): any[] {
    if (!Array.isArray(value)) return [];
    return value.map((item, index) => ({
      actorName: item.actorName ?? item.actor_name ?? '',
      characterName: item.characterName ?? item.character_name ?? '',
      sortOrder: this.optionalNumber(item.sortOrder ?? item.sort_order) || index + 1,
    })).filter((item) => item.actorName);
  }

  private seasonList(value: any): any[] {
    if (!Array.isArray(value)) return [];
    return value.map((season, seasonIndex) => ({
      seasonNumber: this.optionalNumber(season.seasonNumber ?? season.season_number) || seasonIndex + 1,
      title: season.title ?? '',
      description: season.description ?? '',
      releaseYear: this.optionalNumber(season.releaseYear ?? season.release_year),
      episodes: Array.isArray(season.episodes) ? season.episodes.map((episode, episodeIndex) => ({
        episodeNumber: this.optionalNumber(episode.episodeNumber ?? episode.episode_number) || episodeIndex + 1,
        title: episode.title ?? '',
        description: episode.description ?? '',
        durationMinutes: this.optionalNumber(episode.durationMinutes ?? episode.duration_minutes),
      })).filter((episode) => episode.title) : [],
    }));
  }

  private ratingLevel(value: unknown): number {
    const normalized = String(value ?? 'ALL').trim().toUpperCase().replace('-', '');
    if (normalized === 'R') return 2;
    if (normalized === 'PG13') return 1;
    return 0;
  }

  private async filterCatalogForProfile(result: any, req: any): Promise<any> {
    if (!result || !Array.isArray(result.items)) {
      return result;
    }

    try {
      const profileIdVal = req.headers['x-profile-id'] ?? req.user?.profileId;
      if (!profileIdVal) return result;

      const profileId = Number(profileIdVal);
      if (!Number.isInteger(profileId) || profileId <= 0) return result;

      const restrictions = (await callGrpc(this.profileService.getProfileRestrictions({
        accountId: String(req.user.accountId),
        profileId: String(profileId),
      })).catch(() => null)) as any;

      if (!restrictions || !restrictions.parentalControlEnabled || !restrictions.isChild) {
        return result;
      }

      const allowedRating = this.ratingLevel(restrictions.maxAllowedRating ?? restrictions.max_allowed_rating);
      
      const filteredItems = result.items.filter((item: any) => {
        const itemRating = this.ratingLevel(item.ageRating ?? item.age_rating);
        return itemRating <= allowedRating;
      });

      return {
        ...result,
        items: filteredItems,
        totalItems: filteredItems.length,
      };
    } catch (err) {
      console.error('Error filtering catalog for parental control:', err);
      return result;
    }
  }

  private async triggerNewContentNotification(data: any): Promise<void> {
    try {
      const item = data?.content ?? data;
      if (!item) {
        console.error('No content item found in triggerNewContentNotification data:', data);
        return;
      }

      const contentId = item.contentId ?? item.content_id;
      const title = item.title;
      const description = item.description ?? 'Ya disponible en Quetxal TV.';

      if (!contentId || !title) {
        console.error('Missing contentId or title for notification. Item:', item);
        return;
      }

      const allUsersRes: any = await firstValueFrom(this.authService.getAllUsers({}));
      const recipients: string[] = (allUsersRes.users ?? []).map((u: any) => u.email).filter(Boolean);
      
      if (recipients.length === 0) {
        console.log('No recipients found to send automatic notification.');
        return;
      }

      await firstValueFrom(
        this.notificationService.notifyNewContent({
          contentId,
          title,
          description,
          recipients,
        })
      );
      console.log(`Automatic notification sent to ${recipients.length} users for new content: ${title}`);
    } catch (err) {
      console.error('Error triggering auto-notification for new content:', err);
    }
  }
}
