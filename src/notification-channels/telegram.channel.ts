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

  async send(chatId: string, message: string): Promise<void> {
    if (!this.botToken) return;
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${this.botToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: 'Markdown',
          }),
        },
      );
      if (!res.ok) {
        this.logger.error(
          `Telegram send failed (${res.status}): ${await res.text()}`,
        );
      }
    } catch (err) {
      this.logger.error(
        'Telegram send threw',
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}
