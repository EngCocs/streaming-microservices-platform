import { BadRequestException, Body, Controller, Delete, Get, Inject, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { SUBSCRIPTION_CLIENT } from '../grpc/grpc-clients.module';

interface SubscriptionGrpcService {
  listPlans(request: any): Observable<any>;
  getCurrentSubscription(request: any): Observable<any>;
  subscribeToPlan(request: any): Observable<any>;
  changePlan(request: any): Observable<any>;
  cancelSubscription(request: any): Observable<any>;
}

interface FxGrpcService {
  getExchangeRate(request: any): Observable<any>;
  convertPlanPrice(request: any): Observable<any>;
  refreshExchangeRateCache(request: any): Observable<any>;
}

@Controller()
@ApiTags('Subscriptions')
export class SubscriptionsController {
  private subscriptionService: SubscriptionGrpcService;
  private fxService: FxGrpcService;

  constructor(@Inject(SUBSCRIPTION_CLIENT) private readonly subscriptionClient: ClientGrpc) {}

  onModuleInit() {
    this.subscriptionService = this.subscriptionClient.getService<SubscriptionGrpcService>('SubscriptionService');
    this.fxService = this.subscriptionClient.getService<FxGrpcService>('FXService');
  }

  @Get('plans')
  @ApiOperation({ summary: 'Listar planes disponibles' })
  @ApiQuery({ name: 'currency', required: false, example: 'GTQ' })
  listPlans(@Query('currency') currencyCode = 'USD') {
    return callGrpc(this.subscriptionService.listPlans({ currencyCode }));
  }

  @UseGuards(JwtAuthGuard)
  @Get('subscriptions/current')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Obtener suscripcion activa de la cuenta autenticada' })
  current(@Req() req: any) {
    return callGrpc(this.subscriptionService.getCurrentSubscription({ accountId: this.accountId(req) }));
  }

  @UseGuards(JwtAuthGuard)
  @Post('subscriptions')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Suscribirse a un plan' })
  @ApiBody({ schema: { example: { planId: 1, currencyCode: 'GTQ' } } })
  subscribe(@Body() body: any, @Req() req: any) {
    return callGrpc(this.subscriptionService.subscribeToPlan({
      accountId: this.accountId(req),
      planId: Number(body.planId),
      currencyCode: body.currencyCode ?? 'USD',
    }));
  }

  @UseGuards(JwtAuthGuard)
  @Patch('subscriptions/plan')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Cambiar plan activo' })
  @ApiBody({ schema: { example: { newPlanId: 2 } } })
  changePlan(@Body() body: any, @Req() req: any) {
    return callGrpc(this.subscriptionService.changePlan({
      accountId: this.accountId(req),
      newPlanId: Number(body.newPlanId ?? body.planId),
    }));
  }

  @UseGuards(JwtAuthGuard)
  @Delete('subscriptions')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Cancelar suscripcion activa' })
  @ApiBody({ required: false, schema: { example: { reason: 'Cambio de preferencia' } } })
  cancel(@Body() body: any, @Req() req: any) {
    return callGrpc(this.subscriptionService.cancelSubscription({
      accountId: this.accountId(req),
      reason: body?.reason ?? '',
    }));
  }

  @Get('fx/rate')
  @ApiTags('FX')
  @ApiOperation({ summary: 'Consultar tipo de cambio' })
  @ApiQuery({ name: 'from', required: false, example: 'USD' })
  @ApiQuery({ name: 'to', required: false, example: 'GTQ' })
  rate(@Query('from') fromCurrency = 'USD', @Query('to') toCurrency = 'GTQ') {
    return callGrpc(this.fxService.getExchangeRate({ fromCurrency, toCurrency }));
  }

  @Get('fx/convert')
  @ApiTags('FX')
  @ApiOperation({ summary: 'Convertir precio de plan' })
  @ApiQuery({ name: 'price', required: false, example: 10.99 })
  @ApiQuery({ name: 'to', required: false, example: 'GTQ' })
  convert(@Query('price') price = '0', @Query('to') toCurrency = 'GTQ') {
    return callGrpc(this.fxService.convertPlanPrice({ priceUsd: Number(price), toCurrency }));
  }

  @UseGuards(JwtAuthGuard)
  @Post('fx/refresh')
  @ApiTags('FX')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Refrescar cache de tipo de cambio' })
  @ApiBody({ schema: { example: { fromCurrency: 'USD', toCurrency: 'GTQ' } } })
  refreshFx(@Body() body: any) {
    return callGrpc(this.fxService.refreshExchangeRateCache({
      fromCurrency: body.fromCurrency ?? 'USD',
      toCurrency: body.toCurrency ?? 'GTQ',
    }));
  }

  private accountId(req: any): number {
    const accountId = Number(req.user.accountId);
    if (!Number.isInteger(accountId) || accountId <= 0) {
      throw new BadRequestException('Invalid numeric account_id');
    }
    return accountId;
  }
}
