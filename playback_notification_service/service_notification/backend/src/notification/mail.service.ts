import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: nodemailer.Transporter;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    this.from = config.get<string>('MAIL_FROM') ?? 'noreply@quetxal.tv';
    const user = config.get<string>('SMTP_USER');
    const pass = config.get<string>('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host: config.get<string>('SMTP_HOST'),
      port: config.get<number>('SMTP_PORT'),
      secure: false,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  async sendRegistrationEmail(to: string, name: string): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: '¡Bienvenido a Quetxal TV!',
      html: `
        <h2>Hola, ${name}!</h2>
        <p>Tu cuenta en <strong>Quetxal TV</strong> ha sido creada exitosamente.</p>
        <p>Ya puedes explorar nuestro catálogo y disfrutar del contenido.</p>
      `,
    });
  }

  async sendReceiptEmail(
    to: string,
    planName: string,
    amount: number,
    currency: string,
    date: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Confirmación de suscripción — Quetxal TV',
      html: `
        <h2>Recibo de compra</h2>
        <p>Gracias por suscribirte a <strong>Quetxal TV</strong>.</p>
        <table>
          <tr><td><strong>Plan:</strong></td><td>${planName}</td></tr>
          <tr><td><strong>Monto:</strong></td><td>${amount} ${currency}</td></tr>
          <tr><td><strong>Fecha:</strong></td><td>${date}</td></tr>
        </table>
      `,
    });
  }

  async sendNewContentEmail(
    to: string,
    title: string,
    description: string,
  ): Promise<void> {
    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: `Nuevo contenido en Quetxal TV: ${title}`,
      html: `
        <h2>¡Nuevo contenido disponible!</h2>
        <h3>${title}</h3>
        <p>${description}</p>
        <p>Entra a <strong>Quetxal TV</strong> y empieza a verlo ahora.</p>
      `,
    });
  }
}
