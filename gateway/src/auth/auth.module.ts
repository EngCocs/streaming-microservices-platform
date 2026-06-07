import { Module } from '@nestjs/common';
import { JwtAuthGuard } from '../common/auth.guard';
import { AuthController } from './auth.controller';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';

@Module({
  imports: [GrpcClientsModule],
  controllers: [AuthController],
  providers: [JwtAuthGuard],
})
export class AuthModule {}
