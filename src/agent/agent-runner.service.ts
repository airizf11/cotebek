// cotebek/src/agent/agent-runner.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AgentContextService } from './agent-context.service';
import { AgentToolsService } from './agent-tools.service';
import { ConversationMemoryService } from './conversation-memory.service';
import { LlmService } from './llm.service';
import { agentMessages } from 'src/common/templates/message-templates';

// trivial messages are handled without calling the model
const ACK_RE = /^(ok(e|ay)?|sip|siap|ya|iya|yup|mantap|noted|👍|🙏)[\s.!]*$/i;
const THANKS_RE = /^(makasih|terima\s?kasih|thanks?|thx|tengkyu)\b/i;

export interface AgentRunInput {
  appId: string;
  role: string;
  /** who/where the chat happens, e.g. `${appId}:${phone}` */
  conversationKey: string;
  text: string;
}

@Injectable()
export class AgentRunnerService {
  private readonly logger = new Logger(AgentRunnerService.name);
  private readonly totalTimeoutMs: number;
  private readonly maxRounds: number;

  constructor(
    private config: ConfigService,
    private llm: LlmService,
    private agentContext: AgentContextService,
    private agentTools: AgentToolsService,
    private memory: ConversationMemoryService,
  ) {
    this.totalTimeoutMs =
      Number(this.config.get('AGENT_TOTAL_TIMEOUT_MS')) || 30_000;
    this.maxRounds = Number(this.config.get('AGENT_MAX_ROUNDS')) || 2;
  }

  /** channel-agnostic: the adapter supplies deliver() to send the answer back */
  async handle(
    input: AgentRunInput,
    deliver: (text: string) => Promise<void>,
  ): Promise<void> {
    const { appId, role, conversationKey, text } = input;

    /* if (/^\/?reset$/i.test(text.trim())) {
      this.memory.clear(conversationKey);
      await deliver(agentMessages.resetDone());
      return;
    } */ // moved

    const trimmed = text.trim();
    if (ACK_RE.test(trimmed)) return; // nothing to add, avoids ack ping-pong
    if (
      trimmed.length <= 30 &&
      !trimmed.includes('?') &&
      THANKS_RE.test(trimmed)
    ) {
      await deliver(agentMessages.thanksReply());
      return;
    }

    let answer: string;
    let ok = false;
    try {
      answer = await this.llm.chatWithTools(
        [
          {
            role: 'system',
            content: await this.agentContext.buildChatPrompt(appId),
          },
          ...this.memory.get(conversationKey),
          { role: 'user', content: text },
        ],
        await this.agentTools.getTools(appId, role),
        (name, args) => {
          this.logger.log(`Tool ${name} ${JSON.stringify(args)}`);
          return this.agentTools.execute(appId, role, name, args);
        },
        { totalTimeoutMs: this.totalTimeoutMs, maxRounds: this.maxRounds },
      );
      ok = true;
    } catch (err) {
      this.logger.error(
        'LLM failed',
        err instanceof Error ? err.stack : String(err),
      );

      this.agentTools.gap({
        kind:
          err instanceof Error && err.name === 'TimeoutError'
            ? 'timeout'
            : 'llm_error',
        app: appId,
        question: text.slice(0, 200),
      });

      answer =
        err instanceof Error && err.name === 'TimeoutError'
          ? agentMessages.llmTimeout()
          : agentMessages.llmError();
    }

    await deliver(answer);
    // remember only what the user actually received
    if (ok) this.memory.append(conversationKey, text, answer);
  }
}
