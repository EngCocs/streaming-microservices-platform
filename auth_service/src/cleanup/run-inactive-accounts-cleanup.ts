import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { InactiveAccountsCleanupService } from './inactive-accounts-cleanup.service';

function getInactivityDays(): number {
  return Number(process.env.INACTIVITY_DAYS ?? '30');
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const cleanupService = app.get(InactiveAccountsCleanupService);
    await cleanupService.run(getInactivityDays());
  } finally {
    await app.close();
  }
}

bootstrap().catch((error: Error) => {
  console.error(
    JSON.stringify({
      event: 'inactive_accounts_cleanup_failed',
      service: 'auth_service',
      message: error.message,
      stack: error.stack,
      executedAt: new Date().toISOString(),
    }),
  );
  process.exit(1);
});
