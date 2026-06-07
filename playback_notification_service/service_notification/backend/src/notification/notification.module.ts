import { Module } from '@nestjs/common';
import { NotificationController } from './notification.controller';
import { NotificationService } from './notification.service';
import { MailService } from './mail.service';
import { EventProcessorService } from './event-processor.service';

@Module({
  controllers: [NotificationController],
  providers: [NotificationService, MailService, EventProcessorService],
})
export class NotificationModule {}
