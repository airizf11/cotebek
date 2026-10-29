// cotebek/src/notification-channels/whatsapp-webhook.controller.ts
import {
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  Logger,
  Param,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'crypto';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { WhatsappChannel } from './whatsapp.channel';
import { AgentGuardService } from 'src/agent/agent-guard.service';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';
import { APP_ROLES } from 'src/common/constants/enums.constant';
import { AgentRunnerService } from 'src/agent/agent-runner.service';
import { isProduction } from 'src/common/utils/env.util';
import { agentMessages } from 'src/common/templates/message-templates';
import { normalizePhone, parseNumbers } from 'src/common/utils/phone.util';
import { CommandService } from './command.service';

interface WaMessage {
  appId: string;
  instance: string;
  sender: string;
  role: string;
  replyTo: string;
  text: string;
  rawText: string;
  remoteJid: string;
  messageId: string;
  prefix: string;
}

@Controller('webhooks/whatsapp')
export class WhatsappWebhookController {
  private readonly logger = new Logger(WhatsappWebhookController.name);

  constructor(
    private config: ConfigService,
    private appSettings: AppSettingsService,
    private whatsapp: WhatsappChannel,
    // private agentContext: AgentContextService,
    // private llm: LlmService,
    // private memory: ConversationMemoryService,
    private guard: AgentGuardService,
    // private agentTools: AgentToolsService,
    private runner: AgentRunnerService,
    private commands: CommandService,
  ) {}

  @Post(':token')
  @HttpCode(200)
  // handle(@Param('token') token: string, @Body() body: unknown) {
  async handle(@Param('token') token: string, @Body() body: any) {
    const expected = this.config.get<string>('WHATSAPP_WEBHOOK_TOKEN');
    if (!expected) {
      throw new ForbiddenException();
    }

    const a = Buffer.from(token);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new ForbiddenException();
    }

    // on/off
    // opt-in per environment: only the instance with this flag answers
    // if (this.config.get<string>('WHATSAPP_BOT_ENABLED') !== 'true') {

    // same rule as the daily report cron: only production answers
    if (!isProduction(this.config)) {
      return { message: 'Webhook received.' };
    }

    // TEMPORARY: raw payload logging, remove after the format is confirmed
    // this.logger.log(JSON.stringify(body));

    try {
      const msg = await this.resolveOwnerMessage(body);
      if (msg) {
        if (msg.messageId && this.guard.isDuplicate(msg.messageId)) {
          this.logger.log('Ignored: duplicate message');
          return { message: 'Webhook received.' };
        }

        // char msg limit
        if (msg.text.length > 500) {
          /* this.notify(
            msg,
            'Pesannya terlalu panjang. Coba dipersingkat dulu ya.',
          ); */
          this.notify(msg, agentMessages.inputTooLong());
          return { message: 'Webhook received.' };
        }
        const rate = this.guard.checkRate(msg.appId);
        if (rate !== 'ok') {
          this.notify(
            msg,
            rate === 'day'
              ? agentMessages.dailyLimit()
              : agentMessages.tooFast(),
          );
          return { message: 'Webhook received.' };
        }

        this.logger.log(
          `Owner message accepted (app ${msg.appId}, ${msg.text.length} chars)`,
        );

        // markread
        if (msg.messageId) {
          void this.whatsapp
            .markRead(msg.instance, msg.remoteJid, msg.messageId)
            .catch((err) =>
              this.logger.warn(
                `Mark-as-read failed: ${err instanceof Error ? err.message : String(err)}`,
              ),
            );
        }

        // fire-and-forget so the webhook answers Evolution immediately
        /* void this.whatsapp
          .send(msg.replyTo, `Diterima: ${msg.text}`, {
            instanceName: msg.instance,
          })
          .catch((err) =>
            this.logger.error(
              'Reply failed',
              err instanceof Error ? err.stack : String(err),
            ),
          ); */

        // V2
        // queued per tenant, fire-and-forget so Evolution gets an instant 200
        const queued = this.guard.enqueue(msg.appId, () =>
          // V1
          /* this.reply(msg).catch((err) =>
            this.logger.error(
              'Reply failed',
              err instanceof Error ? err.stack : String(err),
            ),
          ), */

          // V2
          /* this.runner
            .handle(
              {
                appId: msg.appId,
                role: msg.role,
                conversationKey: `${msg.appId}:${msg.sender}`,
                text: msg.text,
              },
              (answer) =>
                this.whatsapp.send(msg.replyTo, answer, {
                  instanceName: msg.instance,
                  quotedId: msg.messageId,
                  quotedJid: msg.remoteJid,
                  quotedText: msg.rawText.slice(0, 200),
                }),
            )
            .catch((err) =>
              this.logger.error(
                'Reply failed',
                err instanceof Error ? err.stack : String(err),
              ),
            ), */

          // V3
          this.handleMessage(msg).catch((err) =>
            this.logger.error(
              'Reply failed',
              err instanceof Error ? err.stack : String(err),
            ),
          ),
        );

        // antrean
        if (!queued) {
          this.logger.warn(`Queue full for app ${msg.appId}, message dropped`);
          /* this.notify(
            msg,
            'Masih ada beberapa pertanyaan yang sedang diproses. Kirim lagi sebentar lagi ya.',
          ); */
          this.notify(msg, agentMessages.queueFull());
        }
      }
    } catch (err) {
      this.logger.error(
        'Webhook processing failed',
        err instanceof Error ? err.stack : String(err),
      );
    }

    return { message: 'Webhook received.' };
  }

  /** null = not addressed to the assistant; prefix '*' means every message is */
  private stripTrigger(text: string, prefix: string): string | null {
    const t = text.trim();
    const p = prefix.trim() || '/cote';
    if (p === '*') return t;
    if (!t.toLowerCase().startsWith(p.toLowerCase())) return null;
    const rest = t.slice(p.length);
    if (rest && !/^[\s,:;-]/.test(rest)) return null; // "/coteku" is not "/cote"
    return rest.replace(/^[\s,:;-]+/, '').trim() || 'halo';
  }

  private notify(
    msg: {
      appId: string;
      instance: string;
      replyTo: string;
      messageId: string;
      remoteJid: string;
      rawText: string;
    },
    text: string,
  ) {
    if (!this.guard.shouldNotify(msg.appId)) return;
    void this.whatsapp
      // .send(msg.replyTo, text, { instanceName: msg.instance })
      .send(msg.replyTo, text, {
        instanceName: msg.instance,
        quotedId: msg.messageId,
        quotedJid: msg.remoteJid,
        quotedText: msg.rawText.slice(0, 200),
      })
      .catch((err) =>
        this.logger.error(
          'Notice failed',
          err instanceof Error ? err.stack : String(err),
        ),
      );
  }

  /** commands first (same queue slot), everything else goes to the assistant */
  private async handleMessage(msg: WaMessage): Promise<void> {
    const deliver = (answer: string) =>
      this.whatsapp.send(msg.replyTo, answer, {
        instanceName: msg.instance,
        quotedId: msg.messageId,
        quotedJid: msg.remoteJid,
        quotedText: msg.rawText.slice(0, 200),
      });
    const conversationKey = `${msg.appId}:${msg.sender}`;

    const handled = await this.commands.tryHandle(
      {
        appId: msg.appId,
        role: msg.role,
        channel: 'whatsapp',
        conversationKey,
        text: msg.text,
        prefix: msg.prefix,
      },
      deliver,
    );
    if (handled) return;

    await this.runner.handle(
      { appId: msg.appId, role: msg.role, conversationKey, text: msg.text },
      deliver,
    );
  }

  // V1
  /* private async reply(msg: {
    instance: string;
    replyTo: string;
    text: string;
  }) { */

  // V2
  /* private async reply(msg: {
    appId: string;
    sender: string;
    role: string;
    instance: string;
    replyTo: string;
    text: string;
  }) {
    const memoryKey = `${msg.appId}:${msg.sender}`;
    if (/^\/?reset$/i.test(msg.text.trim())) {
      this.memory.clear(memoryKey);
      await this.whatsapp.send(
        msg.replyTo,
        'Siap, percakapan dimulai dari awal.',
        { instanceName: msg.instance },
      );
      return;
    }
    let answer: string;
    let ok = false;
    try {
      // V1
      /* answer = await this.llm.chat(
        [
          {
            role: 'system',
            content: await this.agentContext.buildWhatsappPrompt(msg.appId),
          },
          ...this.memory.get(msg.appId),
          { role: 'user', content: msg.text },
        ],
        30_000,
      );

      // V2
      const { role } = msg;
      answer = await this.llm.chatWithTools(
        [
          {
            role: 'system',
            content: await this.agentContext.buildWhatsappPrompt(msg.appId),
          },
          ...this.memory.get(memoryKey),
          { role: 'user', content: msg.text },
        ],
        await this.agentTools.getTools(msg.appId, role),
        (name, args) => {
          this.logger.log(`Tool ${name} ${JSON.stringify(args)}`);
          return this.agentTools.execute(msg.appId, role, name, args);
        },
        { totalTimeoutMs: 100_000, maxRounds: 2 },
      );

      // this.memory.append(msg.appId, msg.text, answer);
      ok = true;
    } catch (err) {
      this.logger.error(
        'LLM failed',
        err instanceof Error ? err.stack : String(err),
      );
      answer = answer =
        err instanceof Error && err.name === 'TimeoutError'
          ? 'Jawabannya butuh waktu lebih lama dari biasanya. Coba tanya lagi dengan lebih spesifik ya.'
          : 'Maaf, saat ini saya belum bisa menjawab. Coba lagi sebentar lagi ya.';
    }
    await this.whatsapp.send(msg.replyTo, answer, {
      instanceName: msg.instance,
    });
    if (ok) this.memory.append(memoryKey, msg.text, answer);
  } */

  private async resolveOwnerMessage(body: any): Promise<WaMessage | null> {
    const ignore = (reason: string) => {
      this.logger.log(`Ignored: ${reason}`);
      return null;
    };

    if (body?.event !== 'messages.upsert') return ignore('not a message event');
    const key = body.data?.key;
    if (!key || key.fromMe) return ignore('missing key or fromMe');

    const jids = [key.remoteJid, key.remoteJidAlt].filter(Boolean).map(String);
    // if (jids.some((j) => j.endsWith('@g.us'))) return ignore('group message');

    const chat = String(key.remoteJid ?? '');
    if (!chat.endsWith('@s.whatsapp.net') && !chat.endsWith('@lid')) {
      return ignore('not a private chat (group, channel, or broadcast)');
    }

    const message = body.data?.message;
    const text = message?.conversation ?? message?.extendedTextMessage?.text;
    if (!text) return ignore('no text');

    const instance = String(body.instance ?? '');
    if (!instance.startsWith('app-')) return ignore('unknown instance');
    const appId = instance.slice(4);

    const recorded = await this.appSettings.getValue<string>(
      appId,
      'whatsapp_instance_name',
    );
    if (recorded !== instance) return ignore('instance does not match app');

    const owner = await this.appSettings.getValue<string | string[]>(
      appId,
      SETTINGS_KEYS.OWNER_WHATSAPP_NUMBER,
    );
    // const owners = this.parseNumbers(owner);
    const owners = parseNumbers(owner);
    if (owners.length === 0) return ignore('owner number not set');

    // const senders = jids.map((j) => this.normalizePhone(j.split('@')[0]));
    const senders = jids.map((j) => normalizePhone(j.split('@')[0]));
    const sender = senders.find((s) => owners.includes(s));
    if (!sender) return ignore('sender is not an owner');

    const trigger = await this.appSettings.getValue<string>(
      appId,
      SETTINGS_KEYS.AGENT_TRIGGER_PREFIX,
      '/cote',
    );
    const addressed = this.stripTrigger(String(text), String(trigger ?? ''));
    if (addressed === null) return ignore('no trigger prefix');

    return {
      appId,
      instance,
      sender,
      role: APP_ROLES.OWNER,
      replyTo: sender,
      // text: String(text),
      text: addressed,
      rawText: String(text),
      prefix: String(trigger ?? '').trim() || '/cote',
      remoteJid: String(key.remoteJid ?? ''),
      messageId: String(key.id ?? ''),
    };
  }
}
