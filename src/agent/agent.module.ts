// cotebek/src/agent/agent.module.ts
import { Module } from '@nestjs/common';
import { AgentContextController } from './agent-context.controller';
import { AgentContextService } from './agent-context.service';
import { AgentWebhookController } from './agent-webhook.controller';
import { AgentWebhookService } from './agent-webhook.service';
import { AuthModule } from 'src/auth/auth.module';
import { AppSettingsModule } from 'src/app-settings/app-settings.module';
import { LlmService } from './llm.service';
import { ConversationMemoryService } from './conversation-memory.service';
import { AgentGuardService } from './agent-guard.service';
import { AgentBriefingService } from './agent-briefing.service';

@Module({
  imports: [AuthModule, AppSettingsModule],
  controllers: [AgentContextController, AgentWebhookController],
  providers: [
    AgentContextService,
    AgentWebhookService,
    LlmService,
    ConversationMemoryService,
    AgentGuardService,
    AgentBriefingService,
  ],
  exports: [
    AgentWebhookService,
    AgentContextService,
    LlmService,
    ConversationMemoryService,
    AgentGuardService,
    AgentBriefingService,
  ],
})
export class AgentModule {}
