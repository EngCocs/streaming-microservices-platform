import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth.guard';
import { PlanGuard } from '../common/plan.guard';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { PlaybackController } from './playback.controller';

@Module({
  imports: [GrpcClientsModule],
  controllers: [PlaybackController],
  providers: [JwtAuthGuard, PlanGuard],
})
export class PlaybackModule {}
