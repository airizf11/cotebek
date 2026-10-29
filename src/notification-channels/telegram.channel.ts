// cotebek/src/notification-channels/telegram.channel.ts
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NotificationChannel } from './channel.interface';

@Injectable()
export class TelegramChannel implements NotificationChannel {
  readonly key = 'telegram';
  private readonly logger = new Logger(TelegramChannel.name);
  private readonly botToken?: string;

  constructor(private config: ConfigService) {
    this.botToken = this.config.get<string>('TELEGRAM_BOT_TOKEN');
    if (!this.botToken) {
      this.logger.warn(
        'TELEGRAM_BOT_TOKEN not set — Telegram channel disabled.',
      );
    }
  }

  async send(
    chatId: string,
    message: string,
    meta?: Record<string, string>,
  ): Promise<void> {
    if (!this.botToken) return;
    // strict: the caller wants to know about failures (e.g. the daily report retry)
    const strict = meta?.strict === 'true';
    let failure: unknown = null;
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${this.botToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: 'HTML',
          }),
          signal: AbortSignal.timeout(15_000),
        },
      );
      if (!res.ok) {
        const body = await res.text().catch(() => '');
        this.logger.error(`Telegram send failed (${res.status}): ${body}`);
        failure = new Error(`Telegram send failed (${res.status})`);
      }
    } catch (err) {
      this.logger.error(
        'Telegram send threw',
        err instanceof Error ? err.stack : String(err),
      );
      failure = err;
    }
    if (failure && strict) throw failure;
  }

  // send foto
  async sendPhoto(
    chatId: string,
    base64Png: string,
    caption?: string,
  ): Promise<void> {
    if (!this.botToken) return;
    try {
      const clean = base64Png.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(clean, 'base64');
      const form = new FormData();
      form.append('chat_id', chatId);
      if (caption) form.append('caption', caption);
      form.append(
        'photo',
        new Blob([buffer], { type: 'image/png' }),
        'qrcode.png',
      );

      const res = await fetch(
        `https://api.telegram.org/bot${this.botToken}/sendPhoto`,
        { method: 'POST', body: form },
      );
      if (!res.ok) {
        this.logger.error(
          `Telegram sendPhoto failed (${res.status}): ${await res.text()}`,
        );
      }
    } catch (err) {
      this.logger.error(
        'Telegram sendPhoto threw',
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}
