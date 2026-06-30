import { Module } from '@nestjs/common';
import { GrpcClientsModule } from '../grpc/grpc-clients.module';
import { WatchPartyService } from './watch-party.service';

@Module({
  imports: [GrpcClientsModule],
  providers: [WatchPartyService],
  exports: [WatchPartyService],
})
export class WatchPartyModule {}
