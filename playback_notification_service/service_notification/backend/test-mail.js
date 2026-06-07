// Script de prueba rapida de envio de correo
// Uso: node test-mail.js
// No requiere DB ni gRPC, solo las credenciales SMTP en el .env

require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function main() {
  console.log('Conectando a SMTP:', process.env.SMTP_HOST, process.env.SMTP_PORT);

  // 1. Correo de bienvenida (registro)
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: process.env.SMTP_USER, // se envia a ti mismo para ver el resultado
    subject: '[TEST] Bienvenido a Quetxal TV',
    html: `<h2>Hola, Sebastian!</h2><p>Tu cuenta fue creada exitosamente.</p>`,
  });
  console.log('OK - Correo de registro enviado');

  // 2. Recibo de compra
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: process.env.SMTP_USER,
    subject: '[TEST] Confirmacion de suscripcion - Quetxal TV',
    html: `
      <h2>Recibo de compra</h2>
      <p>Plan: <strong>Premium</strong></p>
      <p>Monto: <strong>9.99 GTQ</strong></p>
      <p>Fecha: <strong>2026-06-05</strong></p>
    `,
  });
  console.log('OK - Correo de compra enviado');

  // 3. Nuevo contenido
  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: process.env.SMTP_USER,
    subject: '[TEST] Nuevo contenido en Quetxal TV: El Origen',
    html: `<h2>Nuevo contenido disponible</h2><h3>El Origen</h3><p>Un thriller de ciencia ficcion.</p>`,
  });
  console.log('OK - Correo de nuevo contenido enviado');

  console.log('\nTodos los correos enviados. Revisa tu bandeja en Mailtrap.');
}

main().catch((err) => {
  console.error('ERROR al enviar correo:', err.message);
  process.exit(1);
});
