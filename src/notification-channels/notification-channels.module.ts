// cotebek/src/notification-channels/notification-channels.module.ts
import { Module } from '@nestjs/common';
import { TelegramChannel } from './telegram.channel';
import { ChannelDispatcherService } from './channel-dispatcher.service';
import { DailyReportSchedulerService } from './daily-report-scheduler.service';
import { TelegramWebhookController } from './telegram-webhook.controller';
import { ReportsModule } from 'src/reports/reports.module';
import { AuthModule } from 'src/auth/auth.module';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
import { ChannelLinkController } from './channel-link.controller';
import { ChannelLinkService } from './channel-link.service';

@Module({
  imports: [ReportsModule, AuthModule, AppSettingsModule],
  controllers: [TelegramWebhookController, ChannelLinkController],
  providers: [
    TelegramChannel,
    ChannelDispatcherService,
    DailyReportSchedulerService,
    ChannelLinkService,
  ],
})
export class NotificationChannelsModule {}
