// cotebek/src/notifications/push-subscription.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq } from 'drizzle-orm';
import { SubscribePushDto } from './dto/subscribe-push.dto';

@Injectable()
export class PushSubscriptionService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async subscribe(orderId: string, dto: SubscribePushDto) {
    await this.db
      .insert(schema.pushSubscriptions)
      .values({
        orderId,
        endpoint: dto.endpoint,
        p256dh: dto.keys.p256dh,
        authKey: dto.keys.auth,
      })
      .onConflictDoUpdate({
        target: schema.pushSubscriptions.endpoint,
        set: { orderId, p256dh: dto.keys.p256dh, authKey: dto.keys.auth },
      });

    return { message: 'Push notifications enabled for this order.' };
  }

  getSubscriptionsForOrder(orderId: string) {
    return this.db
      .select()
      .from(schema.pushSubscriptions)
      .where(eq(schema.pushSubscriptions.orderId, orderId));
  }

  removeSubscription(endpoint: string) {
    return this.db
      .delete(schema.pushSubscriptions)
      .where(eq(schema.pushSubscriptions.endpoint, endpoint));
  }
}
