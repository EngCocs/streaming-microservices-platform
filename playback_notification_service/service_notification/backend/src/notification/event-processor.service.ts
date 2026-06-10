import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationService } from './notification.service';
import { MailService } from './mail.service';

@Injectable()
export class EventProcessorService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(EventProcessorService.name);
  private intervalRef: NodeJS.Timeout | null = null;

  constructor(
    private readonly notificationService: NotificationService,
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap() {
    const intervalMs = this.config.get<number>('POLL_INTERVAL_MS') ?? 5000;
    this.intervalRef = setInterval(() => this.processPending(), intervalMs);
    this.logger.log(`Event processor started — polling every ${intervalMs}ms`);
  }

  onApplicationShutdown() {
    if (this.intervalRef) clearInterval(this.intervalRef);
  }

  private async processPending() {
    let events: any[];
    try {
      events = await this.notificationService.getPendingEvents(50);
    } catch (err) {
      this.logger.error('Error fetching pending events', err);
      return;
    }

    for (const event of events) {
      await this.processOne(event);
    }
  }

  private async processOne(event: any) {
    try {
      await this.dispatch(event);
      await this.notificationService.markSent(event.id);
      this.logger.log(`Sent [${event.event_type}] → ${event.email}`);
    } catch (err: any) {
      const detail = err?.message ?? String(err);
      await this.notificationService.markFailed(event.id, detail);
      this.logger.warn(`Failed [${event.event_type}] → ${event.email}: ${detail}`);
    }
  }

  private async dispatch(event: any) {
    const payload = event.payload ?? {};

    switch (event.event_type) {
      case 'registro':
        await this.mailService.sendRegistrationEmail(event.email, payload.name ?? '');
        break;

      case 'compra':
        await this.mailService.sendReceiptEmail(
          event.email,
          payload.plan_name ?? '',
          payload.amount ?? 0,
          payload.currency ?? '',
          payload.date ?? '',
        );
        break;

      case 'cancelacion':
        await this.mailService.sendCancellationEmail(event.email);
        break;

      case 'nuevo_contenido': {
        // El payload contiene la lista de destinatarios.
        // Un solo evento de BD → el processor distribuye en background.
        const recipients: string[] = payload.recipients ?? [];
        for (const recipient of recipients) {
          try {
            await this.mailService.sendNewContentEmail(
              recipient,
              payload.title ?? '',
              payload.description ?? '',
            );
          } catch (err: any) {
            this.logger.warn(`Failed nuevo_contenido → ${recipient}: ${err?.message}`);
          }
        }
        break;
      }

      default:
        this.logger.warn(`Unknown event_type: ${event.event_type}`);
    }
  }
}
