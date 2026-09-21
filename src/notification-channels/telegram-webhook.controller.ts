// cotebek/src/notification-channels/telegram-webhook.controller.ts
import {
  Body,
  Controller,
  Headers,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelegramChannel } from './telegram.channel';
import { ChannelLinkService } from './channel-link.service';

interface TelegramUpdate {
  message?: { chat: { id: number }; text?: string };
}

@Controller('telegram')
export class TelegramWebhookController {
  constructor(
    private config: ConfigService,
    private telegramChannel: TelegramChannel,
    private channelLinkService: ChannelLinkService,
  ) {}

  @Post('webhook')
  async handleWebhook(
    @Body() update: TelegramUpdate,
    @Headers('x-telegram-bot-api-secret-token') secretHeader?: string,
  ) {
    const expectedSecret = this.config.get<string>('TELEGRAM_WEBHOOK_SECRET');
    if (!expectedSecret || secretHeader !== expectedSecret) {
      throw new UnauthorizedException('Invalid webhook secret.');
    }

    const chatId = update.message?.chat?.id;
    const text = update.message?.text?.trim();
    if (!chatId || !text) return { ok: true };

    // Hapus mention bot (@cotesysbot) dan ubah ke huruf kecil
    const cleanText = text.replace(/@cotesysbot/gi, '').trim();
    const lowerText = cleanText.toLowerCase();

    // ping
    if (['/ping', 'ping'].includes(lowerText)) {
      await this.telegramChannel.send(
        String(chatId),
        'Ping? 🏓 Pong! CoTE System Bot aktif, siap melakukan apa saja yang telah ditugaskan.',
      );
      return { ok: true };
    }

    // linking
    if (/^[A-Z0-9]{8}$/.test(text.toUpperCase())) {
      const appId = await this.channelLinkService.consumeLinkCode(
        text.toUpperCase(),
        'telegram',
        String(chatId),
      );
      if (appId) {
        await this.telegramChannel.send(
          String(chatId),
          'SUKSES! ✅ Berhasil Terhubung! Grup / Chat Room ini sekarang akan terima Update dari CoTE System, berdasarkan yang telah ditugaskan.',
        );
      } else {
        await this.telegramChannel.send(
          String(chatId),
          'MAAF! ❌ Kode salah, tidak valid, atau sudah kedaluwarsa. Silahkan coba lagi.',
        );
      }
    }

    // Sapaan & Help
    if (['/start', '/help', 'help'].includes(lowerText)) {
      await this.telegramChannel.send(
        String(chatId),
        '👋 *Halo! Saya Bot CoTE System.*\n\n' +
          'Saya bisa bantu kirim laporan harian & notifikasi toko.\n\n' +
          '📌 *Perintah yang tersedia:*\n' +
          '• `/ping` - Cek status bot\n' +
          '• `/help` - Tampilkan bantuan ini\n' +
          '• Kirim 8 digit kode dari web admin untuk menghubungkan toko.',
      );
      return { ok: true };
    }

    if (['halo', 'hai', 'hi', 'p', 'halo bot', 'bot'].includes(lowerText)) {
      await this.telegramChannel.send(
        String(chatId),
        'Halo! Ada yang bisa dibantu? Ketik `/help` untuk melihat perintah yang tersedia. 😊',
      );
      return { ok: true };
    }

    return { ok: true };
  }
}
