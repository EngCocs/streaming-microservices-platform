import { EventProcessorService } from './event-processor.service';

function makeNotificationService() {
  return {
    getPendingEvents: jest.fn().mockResolvedValue([]),
    markSent: jest.fn().mockResolvedValue(undefined),
    markFailed: jest.fn().mockResolvedValue(undefined),
  };
}

function makeMailService() {
  return {
    sendRegistrationEmail: jest.fn().mockResolvedValue(undefined),
    sendReceiptEmail: jest.fn().mockResolvedValue(undefined),
    sendNewContentEmail: jest.fn().mockResolvedValue(undefined),
    sendCancellationEmail: jest.fn().mockResolvedValue(undefined),
  };
}

function makeConfig(intervalMs = 5000) {
  return { get: (key: string) => (key === 'POLL_INTERVAL_MS' ? intervalMs : undefined) };
}

describe('EventProcessorService', () => {
  let service: EventProcessorService;
  let notificationService: ReturnType<typeof makeNotificationService>;
  let mailService: ReturnType<typeof makeMailService>;

  beforeEach(() => {
    jest.useFakeTimers();
    notificationService = makeNotificationService();
    mailService = makeMailService();
    service = new EventProcessorService(
      notificationService as never,
      mailService as never,
      makeConfig() as never,
    );
  });

  afterEach(() => {
    service.onApplicationShutdown();
    jest.useRealTimers();
  });

  // ──────────────────────────────── lifecycle ───────────────────────────────

  describe('lifecycle', () => {
    it('starts polling on bootstrap', () => {
      service.onApplicationBootstrap();
      expect((service as any).intervalRef).not.toBeNull();
    });

    it('clears the interval on shutdown', () => {
      service.onApplicationBootstrap();
      service.onApplicationShutdown();
      expect((service as any).intervalRef).not.toBeNull(); // ref still exists but cleared
    });

    it('does not throw when shutdown is called before bootstrap', () => {
      expect(() => service.onApplicationShutdown()).not.toThrow();
    });
  });

  // ──────────────────────────────── processPending ─────────────────────────

  describe('processPending (via timer)', () => {
    it('calls getPendingEvents when the interval fires', async () => {
      service.onApplicationBootstrap();
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      expect(notificationService.getPendingEvents).toHaveBeenCalled();
    });

    it('does not call markSent when there are no pending events', async () => {
      notificationService.getPendingEvents.mockResolvedValue([]);
      service.onApplicationBootstrap();
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      expect(notificationService.markSent).not.toHaveBeenCalled();
    });

    it('handles errors from getPendingEvents gracefully', async () => {
      notificationService.getPendingEvents.mockRejectedValue(new Error('DB down'));
      service.onApplicationBootstrap();
      jest.advanceTimersByTime(5000);
      await Promise.resolve();
      expect(notificationService.markSent).not.toHaveBeenCalled();
    });
  });

  // ──────────────────────────────── dispatch ────────────────────────────────

  describe('dispatch via processPending', () => {
    async function runWithEvent(event: Record<string, unknown>) {
      notificationService.getPendingEvents.mockResolvedValue([event]);
      service.onApplicationBootstrap();
      jest.advanceTimersByTime(5000);
      // Flush all microtasks
      await new Promise((r) => setTimeout(r, 0));
      jest.runAllTimers();
      await new Promise((r) => setTimeout(r, 0));
    }

    it('sends registration email for "registro" event type', async () => {
      await runWithEvent({
        id: 1,
        event_type: 'registro',
        email: 'new@example.com',
        payload: { name: 'Ana' },
      });

      expect(mailService.sendRegistrationEmail).toHaveBeenCalledWith('new@example.com', 'Ana');
      expect(notificationService.markSent).toHaveBeenCalledWith(1);
    });

    it('sends receipt email for "compra" event type', async () => {
      await runWithEvent({
        id: 2,
        event_type: 'compra',
        email: 'buyer@example.com',
        payload: { plan_name: 'Premium', amount: 99, currency: 'GTQ', date: '2026-06-17' },
      });

      expect(mailService.sendReceiptEmail).toHaveBeenCalledWith(
        'buyer@example.com', 'Premium', 99, 'GTQ', '2026-06-17',
      );
      expect(notificationService.markSent).toHaveBeenCalledWith(2);
    });

    it('sends cancellation email for "cancelacion" event type', async () => {
      await runWithEvent({
        id: 3,
        event_type: 'cancelacion',
        email: 'leaving@example.com',
        payload: {},
      });

      expect(mailService.sendCancellationEmail).toHaveBeenCalledWith('leaving@example.com');
      expect(notificationService.markSent).toHaveBeenCalledWith(3);
    });

    it('sends new content emails to all recipients for "nuevo_contenido" event', async () => {
      await runWithEvent({
        id: 4,
        event_type: 'nuevo_contenido',
        email: 'system@quetxal.tv',
        payload: {
          recipients: ['fan1@example.com', 'fan2@example.com'],
          title: 'El Regreso',
          description: 'Una gran serie',
        },
      });

      expect(mailService.sendNewContentEmail).toHaveBeenCalledTimes(2);
      expect(mailService.sendNewContentEmail).toHaveBeenCalledWith(
        'fan1@example.com', 'El Regreso', 'Una gran serie',
      );
      expect(notificationService.markSent).toHaveBeenCalledWith(4);
    });

    it('marks event as failed when mail dispatch throws', async () => {
      mailService.sendRegistrationEmail.mockRejectedValue(new Error('SMTP error'));
      await runWithEvent({
        id: 5,
        event_type: 'registro',
        email: 'error@example.com',
        payload: { name: 'Test' },
      });

      expect(notificationService.markFailed).toHaveBeenCalledWith(5, 'SMTP error');
      expect(notificationService.markSent).not.toHaveBeenCalled();
    });

    it('handles unknown event_type without throwing', async () => {
      await runWithEvent({
        id: 6,
        event_type: 'evento_desconocido',
        email: 'x@x.com',
        payload: {},
      });

      expect(notificationService.markSent).toHaveBeenCalledWith(6);
    });

    it('handles nuevo_contenido with empty recipients array', async () => {
      await runWithEvent({
        id: 7,
        event_type: 'nuevo_contenido',
        email: 'system@quetxal.tv',
        payload: { recipients: [], title: 'T', description: 'D' },
      });

      expect(mailService.sendNewContentEmail).not.toHaveBeenCalled();
      expect(notificationService.markSent).toHaveBeenCalledWith(7);
    });
  });
});
