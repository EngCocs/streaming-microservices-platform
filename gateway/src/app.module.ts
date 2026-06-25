import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { CatalogModule } from './catalog/catalog.module';
import { GrpcClientsModule } from './grpc/grpc-clients.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PlaybackModule } from './playback/playback.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { WatchPartyModule } from './watch-party/watch-party.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GrpcClientsModule,
    AuthModule,
    CatalogModule,
    SubscriptionsModule,
    PlaybackModule,
    NotificationsModule,
    AuditModule,
    WatchPartyModule,
  ],
})
export class AppModule {}
