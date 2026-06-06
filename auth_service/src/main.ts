import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const port = process.env.AUTH_SERVICE_PORT ?? '50051';
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'auth',
        protoPath: join(__dirname, '..', 'proto', 'auth_service.proto'),
        url: `0.0.0.0:${port}`,
      },
    },
  );

  await app.listen();
}
bootstrap();
