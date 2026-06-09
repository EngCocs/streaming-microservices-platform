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

  private generateHtml(params: {
    color: string;
    title: string;
    name: string;
    message: string;
    amountSection?: string;
  }): string {
    const amountSection = params.amountSection ?? '';
    return `<!DOCTYPE html><html lang="es"><head>
<meta charset="UTF-8" />
<style>body { font-family: Arial, sans-serif; margin: 0; padding: 0; background-color: #f4f4f4; }</style>
</head><body style="margin:0; padding:0; background-color:#f4f4f4;">
<table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f4; padding: 20px 0;">
    <tr>
        <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff; border-radius:8px; overflow:hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
                <tr>
                    <td style="background-color:${params.color}; padding: 20px; text-align:center;">
                        <h1 style="color:#ffffff; margin:0; font-size:24px;">Quetxal TV</h1>
                        <p style="color:#ffffff; margin:5px 0 0; font-size:14px;">${params.title}</p>
                    </td>
                </tr>
                <tr>
                    <td style="padding:30px; color:#333333; line-height:1.6;">
                        <h2 style="margin-top:0; color:${params.color};">¡Hola ${params.name}!</h2>
                        <p style="font-size:16px;">${params.message}</p>
                        ${amountSection}
                        <hr style="border:none; border-top:1px solid #eeeeee; margin: 20px 0;">
                        <p style="font-size:12px; color:#999999;">
                            Si no reconoces esta actividad, contacta a soporte inmediatamente.
                        </p>
                    </td>
                </tr>
                <tr>
                    <td style="background-color:#f0f0f0; padding:15px; text-align:center; font-size:12px; color:#999999;">
                        © 2026 Quetxal TV - Proyecto de Arquitectura de Software - USAC
                    </td>
                </tr>
            </table>
        </td>
    </tr>
</table></body></html>`;
  }

  async sendRegistrationEmail(to: string, name: string): Promise<void> {
    const html = this.generateHtml({
      color: '#008080',
      title: '¡Bienvenido a Quetxal TV!',
      name: name || to.split('@')[0],
      message: 'Tu cuenta en <strong>Quetxal TV</strong> ha sido creada exitosamente. Ya puedes explorar nuestro catálogo y disfrutar de las mejores películas y series de la región.',
    });

    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: '¡Bienvenido a Quetxal TV!',
      html,
    });
  }

  async sendReceiptEmail(
    to: string,
    planName: string,
    amount: number,
    currency: string,
    date: string,
  ): Promise<void> {
    const color = '#673AB7';
    const amountSection = `<p style="font-size:14px; color:#777777;">
Monto: <strong style="color:${color}">Q${amount}</strong>
</p>`;

    const html = this.generateHtml({
      color,
      title: 'Confirmación de suscripción — Quetxal TV',
      name: to.split('@')[0],
      message: `Gracias por suscribirte a <strong>Quetxal TV</strong>. Tu suscripción al plan <strong>${planName}</strong> ha sido procesada de manera exitosa con fecha ${date}.`,
      amountSection,
    });

    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Confirmación de suscripción — Quetxal TV',
      html,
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

  async sendCancellationEmail(to: string): Promise<void> {
    const html = this.generateHtml({
      color: '#FF5722',
      title: 'Suscripción cancelada — Quetxal TV',
      name: to.split('@')[0],
      message: 'Hemos recibido tu solicitud de cancelación en <strong>Quetxal TV</strong>. Podrás continuar disfrutando del servicio hasta que termine tu período de facturación actual. Si cambias de parecer, puedes reactivar tu suscripción cuando lo desees desde tu cuenta.',
    });

    await this.transporter.sendMail({
      from: this.from,
      to,
      subject: 'Suscripción cancelada — Quetxal TV',
      html,
    });
  }
}
