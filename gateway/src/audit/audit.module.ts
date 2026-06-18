import { Module } from '@nestjs/common';
import { AdminGuard, JwtAuthGuard } from '../common/auth.guard';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { AuditController } from './audit.controller';
import { AuditService } from './audit.service';

@Module({
  imports: [GrpcClientsModule],
  controllers: [AuditController],
  providers: [AuditService, JwtAuthGuard, AdminGuard],
})
export class AuditModule { }
