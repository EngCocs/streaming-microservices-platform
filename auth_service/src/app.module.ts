import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { CleanupModule } from './cleanup/cleanup.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { ProfilesModule } from './profiles/profiles.module';

@Module({
  imports: [DatabaseModule, AuthModule, ProfilesModule, HealthModule, CleanupModule],
})
export class AppModule {}
