// cotebek/src/notification-channels/whatsapp.channel.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel } from './channel.interface';

function classifyWaError(err: unknown): string {
  const m = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  if (/Connection Closed/i.test(m)) return 'instance_down';
  if (/ECONNREFUSED|ENOTFOUND|EAI_AGAIN|fetch failed/i.test(m))
    return 'network';
  if (/TimeoutError|aborted|timed out/i.test(m)) return 'timeout';
  const status = /\((\d{3})\)/.exec(m)?.[1];
  return status ? `http_${status}` : 'unknown';
}

@Injectable()
export class WhatsappChannel implements NotificationChannel {
  readonly key = 'whatsapp';
  private readonly logger = new Logger(WhatsappChannel.name);
  private readonly baseUrl?: string;
  private readonly masterKey?: string;
  private readonly delayMinMs: number;
  private readonly delayMaxMs: number;

  // Antrian per instance (nomor WA) — biar 1 nomor tidak kirim ke banyak
  // orang bersamaan, tapi nomor usaha lain tetap bebas jalan paralel.
  private queues = new Map<string, Promise<void>>();

  constructor(private config: ConfigService) {
    this.baseUrl = this.config.get<string>('EVOLUTION_API_URL');
    this.masterKey = this.config.get<string>('EVOLUTION_API_KEY');
    this.delayMinMs = Number(this.config.get('WHATSAPP_DELAY_MIN_MS')) || 1500;
    this.delayMaxMs = Number(this.config.get('WHATSAPP_DELAY_MAX_MS')) || 3500;
    if (!this.baseUrl || !this.masterKey) {
      this.logger.warn(
        'EVOLUTION_API_URL/EVOLUTION_API_KEY not set — WhatsApp channel disabled.',
      );
    }
  }

  async send(
    phoneNumber: string,
    message: string,
    meta?: Record<string, string>,
  ): Promise<void> {
    // if (!this.baseUrl || !this.masterKey) return;

    if (!this.baseUrl || !this.masterKey) {
      throw new Error(
        'WhatsApp channel is not configured (EVOLUTION_API_URL / EVOLUTION_API_KEY).',
      );
    }

    const instanceName = meta?.instanceName;
    if (!instanceName) {
      // this.logger.error('WhatsApp send called without instanceName in meta.');

      throw new Error('WhatsApp send called without instanceName in meta.');

      return;
    }

    // const task = () => this.doSend(instanceName, phoneNumber, message);
    const task = () => this.doSend(instanceName, phoneNumber, message, meta);

    const prev = this.queues.get(instanceName) ?? Promise.resolve();
    const next = prev.then(task, task);
    this.queues.set(instanceName, next);
    return next;
  }

  // V1
  /* private async doSend(
    instanceName: string,
    phoneNumber: string,
    message: string,
  ): Promise<void> {
    try {
      const range = this.delayMaxMs - this.delayMinMs;
      const delayMs =
        this.delayMinMs + Math.floor(Math.random() * Math.max(range, 1));

      /* await fetch(`${this.baseUrl}/chat/sendPresence/${instanceName}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.masterKey!,
        },
        body: JSON.stringify({
          number: phoneNumber,
          options: { delay: delayMs, presence: 'composing' },
        }),
        signal: AbortSignal.timeout(5_000),
      }).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, delayMs)); /*

      const res = await fetch(
        `${this.baseUrl}/message/sendText/${instanceName}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.masterKey!,
          },
          // body: JSON.stringify({ number: phoneNumber, text: message }),

          // Evolution shows "typing..." and waits `delay` ms before sending.
          // `number` must be a string: digit-only strings can come back from
          // jsonb settings as JS numbers, which Evolution rejects.
          body: JSON.stringify({
            number: String(phoneNumber),
            text: message,
            delay: delayMs,
          }),
          signal: AbortSignal.timeout(15_000),
        },
      );
      if (!res.ok) {
        /* this.logger.error(
          `WhatsApp send failed (${res.status}): ${await res.text()}`,
        ); /*

        const body = await res.text().catch(() => '');
        throw new Error(`WhatsApp send failed (${res.status}): ${body}`);
      }
    } catch (err) {
      this.logger.error(
        'WhatsApp send threw',
        err instanceof Error ? err.stack : String(err),
      );
      throw err;
    }
  } */

  // V2
  private async doSend(
    instanceName: string,
    phoneNumber: string,
    message: string,
    meta?: Record<string, string>,
  ): Promise<void> {
    try {
      const range = this.delayMaxMs - this.delayMinMs;
      const delayMs =
        this.delayMinMs + Math.floor(Math.random() * Math.max(range, 1));

      const post = (extra: Record<string, unknown>) =>
        fetch(`${this.baseUrl}/message/sendText/${instanceName}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: this.masterKey!,
          },
          body: JSON.stringify({
            number: String(phoneNumber),
            text: message,
            delay: delayMs,
            ...extra,
          }),
          signal: AbortSignal.timeout(15_000),
        });

      // reply-to: quote the message being answered
      const quoted = meta?.quotedId
        ? {
            key: {
              id: meta.quotedId,
              remoteJid: meta.quotedJid,
              fromMe: false,
            },
            message: { conversation: meta.quotedText ?? '' },
          }
        : null;

      let res = await post(quoted ? { quoted } : {});
      if (!res.ok && quoted) {
        this.logger.warn(
          `Quoted send rejected (${res.status}), retrying without quote`,
        );
        res = await post({});
      }
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new Error(`WhatsApp send failed (${res.status}): ${body}`);
      }
    } catch (err) {
      this.logger.error(
        // 'WhatsApp send threw',
        `WA_SEND_FAIL instance=${instanceName} kind=${classifyWaError(err)}`,
        err instanceof Error ? err.stack : String(err),
      );
      throw err;
    }
  }

  /** best effort: blue ticks for a message the assistant is about to answer */
  async markRead(
    instanceName: string,
    remoteJid: string,
    messageId: string,
  ): Promise<void> {
    if (!this.baseUrl || !this.masterKey) return;
    const res = await fetch(
      `${this.baseUrl}/chat/markMessageAsRead/${instanceName}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.masterKey,
        },
        body: JSON.stringify({
          readMessages: [{ remoteJid, fromMe: false, id: messageId }],
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) throw new Error(`markMessageAsRead failed (${res.status})`);
  }
}
