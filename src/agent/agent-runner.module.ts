// cotebek/src/agent/agent-runner.module.ts
import { Module } from '@nestjs/common';
import { AgentModule } from './agent.module';
import { AgentToolsModule } from './agent-tools.module';
import { AgentRunnerService } from './agent-runner.service';

@Module({
  imports: [AgentModule, AgentToolsModule],
  providers: [AgentRunnerService],
  exports: [AgentRunnerService],
})
export class AgentRunnerModule {}
