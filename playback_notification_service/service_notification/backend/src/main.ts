import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'notification',
        protoPath: join(__dirname, 'proto/notification.proto'),
        url: `0.0.0.0:${process.env.GRPC_PORT ?? 50055}`,
      },
    },
  );
  await app.listen();
}
bootstrap();
