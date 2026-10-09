// cotebek/src/orders/orders.module.ts
import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { AuthModule } from 'src/auth/auth.module';
import { AuditModule } from 'src/common/audit.module';
import { PromosModule } from 'src/promos/promos.module';
import { TransactionsModule } from 'src/transactions/transactions.module';
import { TrackingWordsModule } from 'src/common/tracking-words.module';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { AgentModule } from 'src/agent/agent.module';
import { NotificationChannelsModule } from 'src/notification-channels/notification-channels.module';

@Module({
  imports: [
    AuthModule,
    AuditModule,
    PromosModule,
    TransactionsModule,
    TrackingWordsModule,
    AppSettingsModule,
    NotificationsModule,
    AgentModule,
    NotificationChannelsModule,
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
