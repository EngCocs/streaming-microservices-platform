import { MailService } from './mail.service';

function makeConfig(overrides: Record<string, unknown> = {}) {
  const values: Record<string, unknown> = {
    MAIL_FROM: 'noreply@quetxal.tv',
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: 587,
    SMTP_USER: 'user',
    SMTP_PASS: 'pass',
    ...overrides,
  };
  return { get: (key: string) => values[key] };
}

describe('MailService', () => {
  let service: MailService;
  let sendMailMock: jest.Mock;

  beforeEach(() => {
    sendMailMock = jest.fn().mockResolvedValue({ messageId: 'test-id' });

    jest.mock('nodemailer', () => ({
      createTransport: () => ({ sendMail: sendMailMock }),
    }));

    service = new MailService(makeConfig() as never);
    // Replace transporter's sendMail directly on the instance
    (service as any).transporter = { sendMail: sendMailMock };
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  // ──────────────────────────────── sendRegistrationEmail ──────────────────

  describe('sendRegistrationEmail', () => {
    it('sends email with welcome subject', async () => {
      await service.sendRegistrationEmail('ana@example.com', 'Ana');

      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'ana@example.com',
          subject: '¡Bienvenido a Quetxal TV!',
          from: 'noreply@quetxal.tv',
        }),
      );
    });

    it('includes the recipient name in the HTML body', async () => {
      await service.sendRegistrationEmail('user@example.com', 'Carlos');

      const { html } = sendMailMock.mock.calls[0][0];
      expect(html).toContain('Carlos');
    });

    it('falls back to email prefix when name is empty', async () => {
      await service.sendRegistrationEmail('mario@example.com', '');

      const { html } = sendMailMock.mock.calls[0][0];
      expect(html).toContain('mario');
    });
  });

  // ──────────────────────────────── sendReceiptEmail ───────────────────────

  describe('sendReceiptEmail', () => {
    it('sends subscription confirmation with correct subject', async () => {
      await service.sendReceiptEmail('user@example.com', 'Premium', 99, 'GTQ', '2026-06-17');

      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'user@example.com',
          subject: 'Confirmación de suscripción — Quetxal TV',
        }),
      );
    });

    it('includes plan name and amount in the HTML body', async () => {
      await service.sendReceiptEmail('user@example.com', 'Basic', 50, 'GTQ', '2026-06-17');

      const { html } = sendMailMock.mock.calls[0][0];
      expect(html).toContain('Basic');
      expect(html).toContain('50');
    });
  });

  // ──────────────────────────────── sendNewContentEmail ───────────────────

  describe('sendNewContentEmail', () => {
    it('sends email with content title in subject', async () => {
      await service.sendNewContentEmail('fan@example.com', 'New Movie', 'A great film');

      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'fan@example.com',
          subject: expect.stringContaining('New Movie'),
        }),
      );
    });

    it('includes title and description in the email body', async () => {
      await service.sendNewContentEmail('fan@example.com', 'Serie X', 'Una serie emocionante');

      const { html } = sendMailMock.mock.calls[0][0];
      expect(html).toContain('Serie X');
      expect(html).toContain('Una serie emocionante');
    });
  });

  // ──────────────────────────────── sendCancellationEmail ─────────────────

  describe('sendCancellationEmail', () => {
    it('sends cancellation email with correct subject', async () => {
      await service.sendCancellationEmail('leaving@example.com');

      expect(sendMailMock).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'leaving@example.com',
          subject: 'Suscripción cancelada — Quetxal TV',
        }),
      );
    });

    it('includes cancellation message in the HTML body', async () => {
      await service.sendCancellationEmail('leaving@example.com');

      const { html } = sendMailMock.mock.calls[0][0];
      expect(html).toContain('cancelación');
    });
  });

  // ──────────────────────────────── constructor edge cases ────────────────

  describe('constructor', () => {
    it('uses default from address when MAIL_FROM is not configured', () => {
      const svc = new MailService(makeConfig({ MAIL_FROM: undefined }) as never);
      (svc as any).transporter = { sendMail: sendMailMock };

      svc.sendRegistrationEmail('a@b.com', 'User');

      // from field should fallback to default
      expect((svc as any).from).toBe('noreply@quetxal.tv');
    });

    it('creates transporter without auth when SMTP_USER is absent', () => {
      expect(() => new MailService(makeConfig({ SMTP_USER: undefined, SMTP_PASS: undefined }) as never)).not.toThrow();
    });
  });
});
