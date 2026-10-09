// cotebek/src/agent/agent-webhook.controller.ts
import { Controller, Post, Req, UseGuards } from '@nestjs/common';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { AgentWebhookService } from './agent-webhook.service';

@Controller('agent/webhook')
@UseGuards(DualAuthGuard, RolesGuard)
export class AgentWebhookController {
  constructor(private agentWebhookService: AgentWebhookService) {}

  @Post('test')
  @Roles(APP_ROLES.OWNER)
  async test(@Req() req: any) {
    await this.agentWebhookService.push(req.appInfo.id, {
      eventType: 'WEBHOOK_TEST',
      entity: 'system',
      after: { message: 'Connection test from coteadmin.' },
    });
    return {
      message:
        'Test event sent -- check Hermes/Telegram to confirm it was received.',
    };
  }
}
