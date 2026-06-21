import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth.guard';
import { PlanGuard } from '../common/plan.guard';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { CatalogController } from './catalog.controller';

@Module({
  imports: [GrpcClientsModule],
  controllers: [CatalogController],
  providers: [JwtAuthGuard, PlanGuard],
})
export class CatalogModule {}
