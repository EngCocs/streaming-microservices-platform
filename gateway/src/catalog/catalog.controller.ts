import { Body, Controller, Get, Inject, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { CATALOG_CLIENT } from '../grpc/grpc-clients.module';

interface CatalogGrpcService {
  listCatalog(request: any): Observable<any>;
  searchContent(request: any): Observable<any>;
  getContentDetail(request: any): Observable<any>;
  rateContent(request: any): Observable<any>;
  getRecommendation(request: any): Observable<any>;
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

  private pagination(query: any) {
    return {
      page: Number(query.page ?? 1),
      pageSize: Number(query.pageSize ?? query.page_size ?? 20),
    };
  }
}
