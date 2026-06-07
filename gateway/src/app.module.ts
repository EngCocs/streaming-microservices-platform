import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { GrpcClientsModule } from './grpc/grpc-clients.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GrpcClientsModule,
    AuthModule,
    CatalogModule,
    SubscriptionsModule,
  ],
})
export class AppModule {}
