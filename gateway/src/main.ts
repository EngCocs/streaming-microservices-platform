import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { join } from 'path';
import { AppModule } from './app.module';
import { WatchPartyService } from './watch-party/watch-party.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
  app.use(cookieParser());
  app.use('/media', cors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? true,
    credentials: true,
    exposedHeaders: ['Content-Range', 'Content-Length', 'Accept-Ranges'],
  }));
  app.use('/media', express.static(join(process.cwd(), 'uploads')));
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? true,
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Quetxal TV API Gateway')
    .setDescription('Gateway REST que expone los microservicios internos gRPC de Quetxal TV')
    .setVersion('1.0.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .addCookieAuth(process.env.COOKIE_NAME ?? 'refresh_token')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  app.get(WatchPartyService).attach(app.getHttpServer());

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
