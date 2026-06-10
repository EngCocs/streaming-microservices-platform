import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth.guard';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { CatalogController } from './catalog.controller';

@Module({
  imports: [GrpcClientsModule],
  controllers: [CatalogController],
  providers: [JwtAuthGuard],
})
export class CatalogModule {}
