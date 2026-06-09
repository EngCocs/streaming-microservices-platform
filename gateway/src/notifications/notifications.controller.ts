// gateway/src/notifications/notifications.controller.ts
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  OnModuleInit,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { firstValueFrom, map, Observable } from 'rxjs';
import { JwtAuthGuard } from '../common/auth.guard';
import { callGrpc } from '../common/grpc';
import { AUTH_CLIENT, NOTIFICATION_CLIENT } from '../grpc/grpc-clients.module';

interface NotificationGrpcService {
  sendRegistrationEmail(request: any): Observable<any>;
  sendReceiptEmail(request: any): Observable<any>;
  sendCancellationEmail(request: any): Observable<any>;
  notifyNewContent(request: any): Observable<any>;
  getNotificationLog(request: any): Observable<any>;
}

interface AuthGrpcService {
  getAllUsers(request: Record<string, never>): Observable<{ users: Array<{ email: string }> }>;
}

@Controller('notifications')
@ApiTags('Notifications')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
export class NotificationsController implements OnModuleInit {
  private notificationService: NotificationGrpcService;
  private authService: AuthGrpcService;

  constructor(
    @Inject(NOTIFICATION_CLIENT) private readonly notificationClient: ClientGrpc,
    @Inject(AUTH_CLIENT) private readonly authClient: ClientGrpc,
  ) {}

  onModuleInit() {
    this.notificationService =
      this.notificationClient.getService<NotificationGrpcService>('NotificationService');
    this.authService = this.authClient.getService<AuthGrpcService>('AuthService');
  }

  @Post('registration')
  @ApiOperation({ summary: 'Encolar correo de registro para la cuenta autenticada' })
  @ApiBody({ schema: { example: { name: 'Jhon' } } })
  sendRegistration(@Body() body: any, @Req() req: any) {
    return callGrpc(
      this.notificationService.sendRegistrationEmail({
        userId: this.accountId(req),
        email: req.user.email,
        name: body.name ?? req.user.email,
      }),
    );
  }

  @Post('receipt')
  @ApiOperation({ summary: 'Encolar correo de recibo de compra' })
  @ApiBody({
    schema: {
      example: { planName: 'Premium', amount: 15.99, currency: 'GTQ', date: '2026-06-07' },
    },
  })
  sendReceipt(@Body() body: any, @Req() req: any) {
    return callGrpc(
      this.notificationService.sendReceiptEmail({
        userId: this.accountId(req),
        email: req.user.email,
        planName: body.planName ?? body.plan_name,
        amount: Number(body.amount ?? 0),
        currency: body.currency ?? 'USD',
        date: body.date ?? new Date().toISOString(),
      }),
    );
  }

  @Post('content')
  @ApiOperation({ summary: 'Encolar notificacion de nuevo contenido a todos los usuarios' })
  @ApiBody({
    schema: {
      example: {
        contentId: '44444444-4444-4444-4444-444444444401',
        title: 'Nuevo estreno',
        description: 'Ya disponible en Quetxal TV.',
      },
    },
  })
  async notifyContent(@Body() body: any): Promise<any> {
    // Recuperar dinámicamente todos los correos registrados en la plataforma
    const allUsersRes = await firstValueFrom(this.authService.getAllUsers({}));
    const recipients: string[] = (allUsersRes.users ?? []).map((u) => u.email).filter(Boolean);

    return callGrpc(
      this.notificationService.notifyNewContent({
        contentId: body.contentId ?? body.content_id,
        title: body.title,
        description: body.description ?? '',
        recipients,
      }),
    );
  }

  @Get('log')
  @ApiOperation({ summary: 'Consultar log de notificaciones' })
  @ApiQuery({ name: 'email', required: false })
  @ApiQuery({ name: 'eventType', required: false, example: 'registro' })
  @ApiQuery({ name: 'status', required: false, example: 'sent' })
  getLog(@Query() query: any, @Req() req: any) {
    const accountId = this.accountId(req);
    return callGrpc(
      this.notificationService
        .getNotificationLog({
          email: query.email ?? '',
          eventType: query.eventType ?? query.event_type ?? '',
          status: query.status ?? '',
          accountId,
        })
        .pipe(
          map((res: any) => ({
            logs: (res.entries ?? []).map((entry: any) => ({
              id: entry.id,
              eventType: entry.eventType ?? entry.event_type,
              email: entry.email,
              status: (entry.status ?? '').toUpperCase(),
              errorDetail: entry.errorDetail ?? entry.error_detail,
              loggedAt: entry.loggedAt ?? entry.logged_at,
            })),
          })),
        ),
    );
  }

  private accountId(req: any): number {
    const accountId = Number(req.user.accountId);
    if (!Number.isInteger(accountId) || accountId <= 0) {
      throw new BadRequestException('Invalid numeric account_id');
    }
    return accountId;
  }
}
