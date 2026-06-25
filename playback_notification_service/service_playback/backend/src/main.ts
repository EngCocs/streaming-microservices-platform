import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';
import { GrpcBusinessRulesInterceptor } from './playback/grpc-business-rules.interceptor';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'playback',
        protoPath: join(__dirname, 'proto/playback.proto'),
        url: `0.0.0.0:${process.env.GRPC_PORT ?? 50054}`,
      },
    },
  );
  app.useGlobalInterceptors(new GrpcBusinessRulesInterceptor());
  await app.listen();
}
bootstrap();
