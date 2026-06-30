import { Module } from '@nestjs/common';
import { InactiveAccountsCleanupService } from './inactive-accounts-cleanup.service';

@Module({
  providers: [InactiveAccountsCleanupService],
  exports: [InactiveAccountsCleanupService],
})
export class CleanupModule {}
