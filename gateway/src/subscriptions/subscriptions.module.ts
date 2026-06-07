import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth.guard';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { SubscriptionsController } from './subscriptions.controller';

@Module({
  imports: [GrpcClientsModule],
  controllers: [SubscriptionsController],
  providers: [JwtAuthGuard],
})
export class SubscriptionsModule {}
