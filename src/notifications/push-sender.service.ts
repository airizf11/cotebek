// cotebek/src/notifications/push-sender.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as webpush from 'web-push';
import { PushSubscriptionService } from './push-subscription.service';

interface PushPayload {
  title: string;
  body: string;
  url?: string;
}

@Injectable()
export class PushSenderService {
  private readonly logger = new Logger(PushSenderService.name);

  constructor(
    private config: ConfigService,
    private subscriptionService: PushSubscriptionService,
  ) {
    webpush.setVapidDetails(
      this.config.getOrThrow<string>('VAPID_SUBJECT'),
      this.config.getOrThrow<string>('VAPID_PUBLIC_KEY'),
      this.config.getOrThrow<string>('VAPID_PRIVATE_KEY'),
    );
  }

  async notifyOrder(orderId: string, payload: PushPayload) {
    const subs =
      await this.subscriptionService.getSubscriptionsForOrder(orderId);

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.authKey },
            },
            JSON.stringify(payload),
          );
        } catch (err: any) {
          if (err.statusCode === 404 || err.statusCode === 410) {
            // Browser udah unsubscribe/expired di sisi mereka — bersihin.
            await this.subscriptionService.removeSubscription(sub.endpoint);
          } else {
            this.logger.error(
              `Push failed for ${sub.endpoint}: ${err.message}`,
            );
          }
        }
      }),
    );
  }
}
