// cotebek/src/agent-context/agent-context.controller.ts
import { Controller, Get, UseGuards } from '@nestjs/common';
import { DualAuthGuard } from 'src/auth/dual-auth/dual-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { AgentContextService } from './agent-context.service';

@Controller('agent-context')
@UseGuards(DualAuthGuard, RolesGuard)
export class AgentContextController {
  constructor(private readonly agentContextService: AgentContextService) {}

  @Get()
  @Roles(APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN)
  getContext() {
    return this.agentContextService.getContext();
  }
}
