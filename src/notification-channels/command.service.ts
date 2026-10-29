// cotebek/src/notification-channels/command.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConversationMemoryService } from 'src/agent/conversation-memory.service';
import { helpText, parseCommand } from 'src/common/commands/command-registry';
import {
  agentMessages,
  dailyReportTelegram,
} from 'src/common/templates/message-templates';
import { DailyReportSchedulerService } from './daily-report-scheduler.service';

export interface CommandContext {
  appId: string;
  role: string;
  channel: 'whatsapp' | 'telegram';
  conversationKey: string;
  text: string;
  prefix: string;
}

@Injectable()
export class CommandService {
  private readonly logger = new Logger(CommandService.name);

  constructor(
    private memory: ConversationMemoryService,
    private reports: DailyReportSchedulerService,
  ) {}

  /** true = the text was a command and has been handled */
  async tryHandle(
    ctx: CommandContext,
    deliver: (text: string) => Promise<void>,
  ): Promise<boolean> {
    // const parsed = parseCommand(ctx.text);
    const parsed = parseCommand(ctx.text, ctx.channel);
    if (!parsed) return false;
    const { def, args } = parsed;

    if (!def.roles.includes(ctx.role)) {
      await deliver(agentMessages.commandNotAllowed());
      return true;
    }

    switch (def.key) {
      case 'reset':
        this.memory.clear(ctx.conversationKey);
        await deliver(agentMessages.resetDone());
        return true;

      case 'help':
        await deliver(helpText(ctx.role, ctx.prefix));
        return true;

      case 'daily': {
        try {
          const yesterday = /^(kemarin|yesterday)$/i.test(args);
          const data = await this.reports.buildReportData(
            ctx.appId,
            this.reports.reportDate(yesterday ? 'yesterday' : 'today'),
          );
          if (!data) {
            await deliver(agentMessages.dailyNothing());
            return true;
          }
          const text =
            ctx.channel === 'telegram'
              ? dailyReportTelegram(data)
              : await this.reports.renderWhatsapp(ctx.appId, data);
          await deliver(text);
          if (ctx.channel === 'whatsapp') {
            this.memory.seed(ctx.conversationKey, text.slice(0, 3000));
          }
        } catch (err) {
          this.logger.error(
            'Daily report command failed',
            err instanceof Error ? err.stack : String(err),
          );
          await deliver(agentMessages.llmError());
        }
        return true;
      }

      default:
        return false;
    }
  }
}
