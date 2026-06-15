import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { AdminGuard, JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { CATALOG_CLIENT } from '../grpc/grpc-clients.module';

interface CatalogGrpcService {
  listCatalog(request: any): Observable<any>;
  searchContent(request: any): Observable<any>;
  getContentDetail(request: any): Observable<any>;
  rateContent(request: any): Observable<any>;
  getRecommendation(request: any): Observable<any>;
  listAdminContent(request: any): Observable<any>;
  getAdminContent(request: any): Observable<any>;
  createContent(request: any): Observable<any>;
  updateContent(request: any): Observable<any>;
  deleteContent(request: any): Observable<any>;
  scheduleContentRelease(request: any): Observable<any>;
}

@Controller()
@ApiTags('Catalog')
export class CatalogController {
  private catalogService: CatalogGrpcService;

  constructor(@Inject(CATALOG_CLIENT) private readonly catalogClient: ClientGrpc) {}

  onModuleInit() {
    this.catalogService = this.catalogClient.getService<CatalogGrpcService>('CatalogRatingService');
  }

  @Get('catalog')
  @ApiOperation({ summary: 'Listar catalogo' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 20 })
  @ApiQuery({ name: 'sortOrder', required: false, example: 1, description: '1=title asc, 2=title desc, 3=year desc, 4=recommendation desc' })
  list(@Query() query: any) {
    return callGrpc(this.catalogService.listCatalog({
      pagination: this.pagination(query),
      sortOrder: Number(query.sortOrder ?? 1),
    }));
  }

  @Get('catalog/search')
  @ApiOperation({ summary: 'Buscar contenido por texto/filtros' })
  @ApiQuery({ name: 'q', required: false, example: 'matrix' })
  @ApiQuery({ name: 'category', required: false, example: 'Peliculas' })
  @ApiQuery({ name: 'genre', required: false, example: 'Accion' })
  @ApiQuery({ name: 'contentType', required: false, example: 1, description: '1=movie, 2=series' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'pageSize', required: false, example: 20 })
  @ApiQuery({ name: 'sortOrder', required: false, example: 1 })
  search(@Query() query: any) {
    return callGrpc(this.catalogService.searchContent({
      query: query.q ?? query.query ?? '',
      category: query.category ?? '',
      genre: query.genre ?? '',
      contentType: Number(query.contentType ?? 0),
      pagination: this.pagination(query),
      sortOrder: Number(query.sortOrder ?? 1),
    }));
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

  @UseGuards(JwtAuthGuard)
  @Post('catalog/:contentId/rating')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Calificar contenido' })
  @ApiParam({ name: 'contentId', example: '1' })
  @ApiBody({
    description: 'Use ratingType=1 with stars only, or ratingType=2 with recommended only.',
    schema: {
      type: 'object',
      properties: {
        profileId: { type: 'string', example: '1' },
        ratingType: { type: 'number', enum: [1, 2], description: '1=STARS, 2=THUMB' },
        stars: { type: 'number', minimum: 1, maximum: 5, example: 5 },
        recommended: { type: 'boolean', example: true },
      },
    },
    examples: {
      stars: {
        summary: 'Stars rating',
        value: { profileId: '1', ratingType: 1, stars: 5 },
      },
      thumbUp: {
        summary: 'Thumb recommendation',
        value: { profileId: '1', ratingType: 2, recommended: true },
      },
      thumbDown: {
        summary: 'Thumb down',
        value: { profileId: '1', ratingType: 2, recommended: false },
      },
    },
  })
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
  @ApiOperation({ summary: 'Admin: crear pelicula o serie' })
  createAdmin(@Body() body: any, @Req() req: any) {
    return callGrpc(this.catalogService.createContent({
      ...this.adminContentPayload(body),
      adminUserId: String(req.user.accountId),
    }));
  }

  @UseGuards(JwtAuthGuard, AdminGuard)
  @Patch('admin/catalog/:contentId')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Admin: editar metadatos de contenido' })
  @ApiParam({ name: 'contentId', example: '1' })
  updateAdmin(@Param('contentId') contentId: string, @Body() body: any, @Req() req: any) {
    return callGrpc(this.catalogService.updateContent({
      contentId,
      ...this.adminContentPayload(body),
      adminUserId: String(req.user.accountId),
    }));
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
      ageRating: body.ageRating ?? body.age_rating ?? '',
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
}
