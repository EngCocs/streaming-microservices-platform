import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { NotificationService } from './notification.service';

@Controller()
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @GrpcMethod('NotificationService', 'SendRegistrationEmail')
  async sendRegistrationEmail(data: {
    user_id?: number;
    userId?: number;
    email: string;
    name: string;
  }) {
    const userId = data.user_id ?? data.userId;
    if (!data.email || !userId) {
      throw new RpcException({ code: status.INVALID_ARGUMENT, message: 'user_id y email son requeridos' });
    }
    await this.notificationService.insertIncomingEvent('registro', userId, data.email, {
      name: data.name,
    });
    return { success: true, message: 'Evento de registro encolado' };
  }

  @GrpcMethod('NotificationService', 'SendReceiptEmail')
  async sendReceiptEmail(data: {
    user_id?: number;
    userId?: number;
    email: string;
    plan_name?: string;
    planName?: string;
    amount: number;
    currency: string;
    date: string;
  }) {
    const userId = data.user_id ?? data.userId;
    if (!data.email || !userId) {
      throw new RpcException({ code: status.INVALID_ARGUMENT, message: 'user_id y email son requeridos' });
    }
    await this.notificationService.insertIncomingEvent('compra', userId, data.email, {
      plan_name: data.plan_name ?? data.planName,
      amount: data.amount,
      currency: data.currency,
      date: data.date,
    });
    return { success: true, message: 'Evento de compra encolado' };
  }

  @GrpcMethod('NotificationService', 'SendCancellationEmail')
  async sendCancellationEmail(data: {
    user_id?: number;
    userId?: number;
    email: string;
  }) {
    const userId = data.user_id ?? data.userId;
    if (!data.email || !userId) {
      throw new RpcException({ code: status.INVALID_ARGUMENT, message: 'user_id y email son requeridos' });
    }
    await this.notificationService.insertIncomingEvent('cancelacion', userId, data.email, {});
    return { success: true, message: 'Evento de cancelación encolado' };
  }

  @GrpcMethod('NotificationService', 'NotifyNewContent')
  async notifyNewContent(data: {
    content_id?: string;
    contentId?: string;
    title: string;
    description: string;
    recipients: string[];
  }) {
    const contentId = data.content_id ?? data.contentId;
    if (!contentId || !data.title) {
      throw new RpcException({ code: status.INVALID_ARGUMENT, message: 'content_id y title son requeridos' });
    }
    await this.notificationService.insertIncomingEvent(
      'nuevo_contenido',
      0,
      'batch',
      {
        content_id: contentId,
        title: data.title,
        description: data.description,
        recipients: data.recipients ?? [],
      },
    );
    return { success: true, message: 'Evento de nuevo contenido encolado' };
  }

  @GrpcMethod('NotificationService', 'GetNotificationLog')
  async getNotificationLog(data: {
    email?: string;
    event_type?: string;
    eventType?: string;
    status?: string;
    account_id?: number;
    accountId?: number;
  }) {
    const rows = await this.notificationService.getLog({
      email: data.email || undefined,
      eventType: data.event_type || data.eventType || undefined,
      status: data.status || undefined,
      userId: data.account_id ?? data.accountId ?? undefined,
    });
    return {
      entries: rows.map((r) => ({
        id: r.id,
        event_type: r.event_type,
        email: r.email,
        status: r.status,
        error_detail: r.error_detail ?? '',
        logged_at: r.logged_at instanceof Date
          ? r.logged_at.toISOString()
          : (r.logged_at ? String(r.logged_at) : null),
      })),
    };
  }
}
