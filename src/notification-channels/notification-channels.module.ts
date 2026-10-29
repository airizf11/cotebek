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
import { WhatsappChannel } from './whatsapp.channel';
import { WhatsappConnectController } from './whatsapp-connect.controller';
import { WhatsappConnectService } from './whatsapp-connect.service';
import { AuditModule } from 'src/common/audit.module';
import { AgentModule } from 'src/agent/agent.module';
import { CommandService } from './command.service';

@Module({
  imports: [
    ReportsModule,
    AuthModule,
    AppSettingsModule,
    AuditModule,
    AgentModule,
    // AgentToolsModule,
  ],
  controllers: [
    TelegramWebhookController,
    ChannelLinkController,
    WhatsappConnectController,
    // WhatsappWebhookController,
  ],
  providers: [
    TelegramChannel,
    WhatsappChannel,
    ChannelDispatcherService,
    DailyReportSchedulerService,
    ChannelLinkService,
    WhatsappConnectService,
    CommandService,
  ],
  exports: [ChannelDispatcherService, WhatsappChannel, CommandService],
})
export class NotificationChannelsModule {}
