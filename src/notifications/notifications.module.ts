// cotebek/src/notifications/notifications.module.ts
import { Module } from '@nestjs/common';
import { PushSubscriptionService } from './push-subscription.service';
import { PushSenderService } from './push-sender.service';

@Module({
  providers: [PushSubscriptionService, PushSenderService],
  exports: [PushSubscriptionService, PushSenderService],
})
export class NotificationsModule {}
