// cotebek/src/agent/agent-whatsapp.module.ts
import { Module } from '@nestjs/common';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
import { NotificationChannelsModule } from 'src/notification-channels/notification-channels.module';
import { WhatsappWebhookController } from 'src/notification-channels/whatsapp-webhook.controller';
import { AgentModule } from './agent.module';
import { AgentRunnerModule } from './agent-runner.module';

@Module({
  imports: [
    AppSettingsModule,
    NotificationChannelsModule,
    AgentModule,
    // AgentToolsModule,
    AgentRunnerModule,
  ],
  controllers: [WhatsappWebhookController],
})
export class AgentWhatsappModule {}
