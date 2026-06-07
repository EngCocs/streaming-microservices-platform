import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth.guard';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [GrpcClientsModule],
  controllers: [NotificationsController],
  providers: [JwtAuthGuard],
})
export class NotificationsModule {}
