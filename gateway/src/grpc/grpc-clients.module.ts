import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';

export const AUTH_CLIENT = 'AUTH_CLIENT';
export const CATALOG_CLIENT = 'CATALOG_CLIENT';
export const SUBSCRIPTION_CLIENT = 'SUBSCRIPTION_CLIENT';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: AUTH_CLIENT,
        transport: Transport.GRPC,
        options: {
          package: 'auth',
          protoPath: join(__dirname, '..', '..', 'proto', 'auth_service.proto'),
          url: process.env.AUTH_GRPC_URL ?? 'auth_service:50051',
        },
      },
      {
        name: CATALOG_CLIENT,
        transport: Transport.GRPC,
        options: {
          package: 'quetxaltv.catalog.v1',
          protoPath: join(__dirname, '..', '..', 'proto', 'catalog_rating.proto'),
          url: process.env.CATALOG_GRPC_URL ?? 'catalog_rating_service:50052',
        },
      },
      {
        name: SUBSCRIPTION_CLIENT,
        transport: Transport.GRPC,
        options: {
          package: 'subscriptionfx',
          protoPath: join(__dirname, '..', '..', 'proto', 'subscription_fx.proto'),
          url: process.env.SUBSCRIPTION_GRPC_URL ?? 'subscription_service:50053',
        },
      },
    ]),
  ],
  exports: [ClientsModule],
})
export class GrpcClientsModule {}
