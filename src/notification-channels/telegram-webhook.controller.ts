// cotebek/src/notification-channels/telegram-webhook.controller.ts
import {
  Body,
  Controller,
  Headers,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { timingSafeEqual } from 'crypto';
import { TelegramChannel } from './telegram.channel';
import { ChannelLinkService } from './channel-link.service';
import { DailyReportSchedulerService } from './daily-report-scheduler.service';
import { ChannelDispatcherService } from './channel-dispatcher.service';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { WhatsappConnectService } from './whatsapp-connect.service';
import { resolveApp } from './telegram-command.util';
import { AuditService } from 'src/common/services/audit.service';
import { APP_ROLES, AUDIT_ACTIONS } from 'src/common/constants/enums.constant';
import { botMessages } from 'src/common/templates/message-templates';
import { CommandService } from './command.service';
import { helpTelegramSections } from 'src/common/commands/command-registry';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';

interface TelegramUpdate {
  message?: { chat: { id: number }; from?: { id: number }; text?: string };
}

@Controller('telegram')
export class TelegramWebhookController {
  constructor(
    private config: ConfigService,
    private telegramChannel: TelegramChannel,
    private channelLinkService: ChannelLinkService,
    private dailyReportScheduler: DailyReportSchedulerService,
    private channelDispatcher: ChannelDispatcherService,
    private appSettingsService: AppSettingsService,
    private whatsappConnectService: WhatsappConnectService,
    private auditService: AuditService,
    private commandService: CommandService,
  ) {}

  private safeEqual(a: string, b: string): boolean {
    const x = Buffer.from(a);
    const y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
  }

  private async resolveForCommand(
    chatId: number,
    fromId: number | undefined,
    command: string,
    args: string[],
    options: { hasValue: boolean; exampleValue?: string; privileged: boolean },
  ): Promise<{ appId: string; name: string; value?: string } | null> {
    const apps = await this.channelLinkService.findAppsByChatId(
      'telegram',
      String(chatId),
    );
    const resolved = resolveApp(command, args, apps, options);
    if (!resolved.ok) {
      await this.telegramChannel.send(String(chatId), resolved.message);
      return null;
    }

    if (options.privileged) {
      const adminId = await this.appSettingsService.getValue<string>(
        resolved.app.appId,
        'telegram_admin_user_id',
      );
      if (!adminId || !fromId || String(adminId) !== String(fromId)) {
        await this.telegramChannel.send(
          String(chatId),
          botMessages.notAuthorized(resolved.app.name),
        );
        return null;
      }
    }

    return {
      appId: resolved.app.appId,
      name: resolved.app.name,
      value: resolved.value,
    };
  }

  private async auditSetting(
    appId: string,
    fromId: number | undefined,
    before: Record<string, unknown>,
    after: Record<string, unknown>,
  ): Promise<void> {
    await this.auditService.log({
      appId,
      action: AUDIT_ACTIONS.UPDATE_NOTIFICATION_SETTING,
      entity: 'app_settings',
      before,
      after: {
        ...after,
        via: 'telegram',
        telegramUserId: fromId ? String(fromId) : null,
      },
    });
  }

  @Post('webhook')
  async handleWebhook(
    @Body() update: TelegramUpdate,
    @Headers('x-telegram-bot-api-secret-token') secretHeader?: string,
  ) {
    const expectedSecret = this.config.get<string>('TELEGRAM_WEBHOOK_SECRET');
    if (
      !expectedSecret ||
      !secretHeader ||
      !this.safeEqual(secretHeader, expectedSecret)
    ) {
      throw new UnauthorizedException('Invalid webhook secret.');
    }

    const chatId = update.message?.chat?.id;
    const text = update.message?.text?.trim();
    if (!chatId || !text) return { ok: true };

    const cleanText = text.replace(/@cotesysbot/gi, '').trim();
    const lowerText = cleanText.toLowerCase();

    // V1
    /* const fromId = update.message?.from?.id;

    const privilegedCommands = [
      '/waauto',
      '/wareportto',
      '/waconnect',
      '/watest',
    ];
    const isPrivileged = privilegedCommands.some(
      (c) => lowerText === c || lowerText.startsWith(`${c} `),
    );
    if (isPrivileged) {
      const linkedAppId = await this.channelLinkService.findAppIdByChatId(
        'telegram',
        String(chatId),
      );
      if (linkedAppId) {
        const adminId = await this.appSettingsService.getValue<string>(
          linkedAppId,
          'telegram_admin_user_id',
        );
        if (!adminId || !fromId || String(adminId) !== String(fromId)) {
          await this.telegramChannel.send(
            String(chatId),
            'Perintah ini hanya untuk pemilik/admin yang menghubungkan chat ini. Jika kamu pemiliknya, hubungkan ulang dengan kode baru dari web admin.',
          );
          return { ok: true };
        }
      }
    }

    // wa auto on/off
    if (lowerText.startsWith('/waauto')) {
      const appId = await this.channelLinkService.findAppIdByChatId(
        'telegram',
        String(chatId),
      );
      if (!appId) {
        await this.telegramChannel.send(
          String(chatId),
          'Chat ini belum terhubung ke usaha manapun.',
        );
        return { ok: true };
      }
      const arg = cleanText.split(/\s+/)[1]?.toLowerCase();
      if (arg !== 'on' && arg !== 'off') {
        await this.telegramChannel.send(
          String(chatId),
          'Format: /waauto on atau /waauto off',
        );
        return { ok: true };
      }
      if (arg === 'on') {
        const instanceName = await this.appSettingsService.getValue<string>(
          appId,
          'whatsapp_instance_name',
        );
        if (!instanceName) {
          await this.telegramChannel.send(
            String(chatId),
            'WhatsApp belum terhubung. Jalankan /waconnect dulu.',
          );
          return { ok: true };
        }
      }
      await this.appSettingsService.upsert(appId, {
        key: 'wa_auto_send_order_status',
        value: arg === 'on',
      });
      await this.telegramChannel.send(
        String(chatId),
        arg === 'on'
          ? 'Update order otomatis via WhatsApp AKTIF. Customer dapat pesan saat status Siap diambil dan Selesai.'
          : 'Update order otomatis via WhatsApp dimatikan.',
      );
      return { ok: true };
    }

    // wa report to
    if (lowerText.startsWith('/wareportto')) {
      const appId = await this.channelLinkService.findAppIdByChatId(
        'telegram',
        String(chatId),
      );
      if (!appId) {
        await this.telegramChannel.send(
          String(chatId),
          'Chat ini belum terhubung ke usaha manapun.',
        );
        return { ok: true };
      }
      const number = cleanText.split(/\s+/)[1];
      if (!number) {
        await this.telegramChannel.send(
          String(chatId),
          'Format: /wareportto 628xxxxxxxxxx',
        );
        return { ok: true };
      }
      await this.appSettingsService.upsert(appId, {
        key: 'whatsapp_report_number',
        value: number,
      });
      await this.telegramChannel.send(
        String(chatId),
        `Laporan harian WhatsApp akan dikirim ke ${number} mulai besok.`,
      );
      return { ok: true };
    }

    // wa konek
    if (lowerText === '/waconnect') {
      const appId = await this.channelLinkService.findAppIdByChatId(
        'telegram',
        String(chatId),
      );
      if (!appId) {
        await this.telegramChannel.send(
          String(chatId),
          'Chat ini belum terhubung ke usaha manapun.',
        );
        return { ok: true };
      }
      try {
        const { instanceName, qrcodeBase64 } =
          await this.whatsappConnectService.connect(appId);
        if (!qrcodeBase64) {
          await this.telegramChannel.send(
            String(chatId),
            `Instance ${instanceName} dibuat, tapi QR code tidak tersedia. Cek Evolution Manager.`,
          );
          return { ok: true };
        }
        await this.telegramChannel.sendPhoto(
          String(chatId),
          qrcodeBase64,
          'Scan QR ini pakai WhatsApp (Linked Devices) dalam 60 detik.',
        );
      } catch (err) {
        await this.telegramChannel.send(
          String(chatId),
          `Gagal connect WhatsApp: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
      return { ok: true };
    }

    // wa tes
    if (lowerText.startsWith('/watest')) {
      const appId = await this.channelLinkService.findAppIdByChatId(
        'telegram',
        String(chatId),
      );
      if (!appId) {
        await this.telegramChannel.send(
          String(chatId),
          'Chat ini belum terhubung ke usaha manapun.',
        );
        return { ok: true };
      }
      const number = cleanText.split(/\s+/)[1];
      if (!number) {
        await this.telegramChannel.send(
          String(chatId),
          'Format: /watest 628xxxxxxxxxx',
        );
        return { ok: true };
      }
      const instanceName = await this.appSettingsService.getValue<string>(
        appId,
        'whatsapp_instance_name',
      );
      if (!instanceName) {
        await this.telegramChannel.send(
          String(chatId),
          'WhatsApp belum terhubung untuk usaha ini.',
        );
        return { ok: true };
      }
      await this.channelDispatcher.send(
        'whatsapp',
        number,
        'Tes WhatsApp dari CoTE System berhasil ✅',
        { instanceName },
      );
      await this.telegramChannel.send(
        String(chatId),
        `Pesan tes dikirim ke ${number}.`,
      );
      return { ok: true };
    }

    if (['/laporan', 'laporan'].includes(lowerText)) {
      const appId = await this.channelLinkService.findAppIdByChatId(
        'telegram',
        String(chatId),
      );
      if (!appId) {
        await this.telegramChannel.send(
          String(chatId),
          'Chat ini belum terhubung ke usaha manapun.',
        );
        return { ok: true };
      }
      const dateStr = new Date().toISOString().slice(0, 10);
      await this.dailyReportScheduler.sendReportForApp(
        appId,
        String(chatId),
        dateStr,
      );
      return { ok: true };
    } */

    // V2
    /* const fromId = update.message?.from?.id;
    const [rawCmd, ...args] = cleanText.split(/\s+/);
    const cmd = rawCmd.toLowerCase();
    const reply = (message: string) =>
      this.telegramChannel.send(String(chatId), message);

    if (cmd === '/usaha') {
      const apps = await this.channelLinkService.findAppsByChatId(
        'telegram',
        String(chatId),
      );
      await reply(
        apps.length === 0
          ? 'Chat ini belum terhubung ke usaha manapun.'
          : `Usaha di chat ini:\n${apps.map((a, i) => `${i + 1}. ${escapeHtml(a.name)}`).join('\n')}`,
      );
      return { ok: true };
    }

    if (cmd === '/unlink') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/unlink',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      await this.channelLinkService.unlink(target.appId, 'telegram', {
        telegramUserId: fromId ? String(fromId) : null,
      });
      await reply(
        `${escapeHtml(target.name)}: chat ini sudah diputus. Hubungkan lagi dengan kode baru dari web admin kalau perlu.`,
      );
      return { ok: true };
    }

    if (cmd === '/waauto') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/waauto',
        args,
        {
          hasValue: true,
          exampleValue: 'on',
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      const name = escapeHtml(target.name);
      const value = target.value?.toLowerCase();
      if (value !== 'on' && value !== 'off') {
        await reply('Format: /waauto on atau /waauto off');
        return { ok: true };
      }
      if (value === 'on') {
        const instanceName = await this.appSettingsService.getValue<string>(
          target.appId,
          'whatsapp_instance_name',
        );
        if (!instanceName) {
          await reply(
            `${name}: WhatsApp belum terhubung. Jalankan /waconnect dulu.`,
          );
          return { ok: true };
        }
      }

      const before = await this.appSettingsService.getValue<boolean>(
        target.appId,
        'wa_auto_send_order_status',
        false,
      );
      await this.appSettingsService.upsert(target.appId, {
        key: 'wa_auto_send_order_status',
        value: value === 'on',
      });
      await this.auditSetting(
        target.appId,
        fromId,
        { wa_auto_send_order_status: before },
        { wa_auto_send_order_status: value === 'on' },
      );

      await reply(
        value === 'on'
          ? `${name}: update order otomatis via WhatsApp AKTIF. Customer dapat pesan saat status Siap diambil dan Selesai.`
          : `${name}: update order otomatis via WhatsApp dimatikan.`,
      );
      return { ok: true };
    }

    if (cmd === '/wareportto') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/wareportto',
        args,
        {
          hasValue: true,
          exampleValue: '628xxxxxxxxxx',
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      if (!target.value || !/^\d{8,15}$/.test(target.value)) {
        await reply(
          'Format: /wareportto 628xxxxxxxxxx (angka saja, tanpa + atau spasi)',
        );
        return { ok: true };
      }

      const before = await this.appSettingsService.getValue<string>(
        target.appId,
        'whatsapp_report_number',
      );
      await this.appSettingsService.upsert(target.appId, {
        key: 'whatsapp_report_number',
        value: target.value,
      });
      // const mask = (n?: string | null) => (n ? `***${n.slice(-4)}` : null);
      await this.auditSetting(
        target.appId,
        fromId,
        // { whatsapp_report_number: mask(before) },
        // { whatsapp_report_number: mask(target.value) },
        { whatsapp_report_number: before ?? null },
        { whatsapp_report_number: target.value },
      );

      await reply(
        `${escapeHtml(target.name)}: laporan harian WhatsApp akan dikirim ke ${target.value} mulai besok.`,
      );
      return { ok: true };
    }

    if (cmd === '/waconnect') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/waconnect',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      try {
        // const { instanceName, qrcodeBase64 } =
        const { instanceName, qrcodeBase64, alreadyConnected } =
          await this.whatsappConnectService.connect(target.appId, {
            telegramUserId: fromId ? String(fromId) : null,
          });

        // dah konek
        if (alreadyConnected) {
          await reply(`${escapeHtml(target.name)}: WhatsApp sudah tersambung.`);
          return { ok: true };
        }

        if (!qrcodeBase64) {
          await reply(
            `${escapeHtml(target.name)}: instance ${instanceName} dibuat, tapi QR code tidak tersedia. Cek Evolution Manager.`,
          );
          return { ok: true };
        }
        await this.telegramChannel.sendPhoto(
          String(chatId),
          qrcodeBase64,
          `${target.name}: scan QR ini pakai WhatsApp (Linked Devices) dalam 60 detik.`,
        );
      } catch (err) {
        await reply(
          `Gagal connect WhatsApp: ${escapeHtml(err instanceof Error ? err.message : String(err))}`,
        );
      }
      return { ok: true };
    }

    if (cmd === '/wadisconnect') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/wadisconnect',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      try {
        const { disconnected } = await this.whatsappConnectService.disconnect(
          target.appId,
          { telegramUserId: fromId ? String(fromId) : null },
        );
        await reply(
          disconnected
            ? `${escapeHtml(target.name)}: WhatsApp diputus dan update order otomatis dimatikan. Jalankan /waconnect untuk menghubungkan lagi.`
            : `${escapeHtml(target.name)}: WhatsApp belum terhubung.`,
        );
      } catch (err) {
        await reply(
          `Gagal memutus WhatsApp: ${escapeHtml(err instanceof Error ? err.message : String(err))}`,
        );
      }
      return { ok: true };
    }

    if (cmd === '/watest') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/watest',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      const name = escapeHtml(target.name);
      const instanceName = await this.appSettingsService.getValue<string>(
        target.appId,
        'whatsapp_instance_name',
      );
      const number = await this.appSettingsService.getValue<string>(
        target.appId,
        'whatsapp_report_number',
      );
      if (!instanceName) {
        await reply(
          `${name}: WhatsApp belum terhubung. Jalankan /waconnect dulu.`,
        );
        return { ok: true };
      }
      if (!number) {
        await reply(
          `${name}: nomor laporan belum diatur. Gunakan /wareportto dulu.`,
        );
        return { ok: true };
      }

      await this.channelDispatcher.send(
        'whatsapp',
        number,
        'Tes WhatsApp dari CoTE System berhasil ✅',
        { instanceName },
      );
      await reply(`${name}: pesan tes dikirim ke ${number}.`);

      try {
        await this.channelDispatcher.send(
          'whatsapp',
          number,
          'Tes WhatsApp dari CoTE System berhasil ✅',
          { instanceName },
        );
        await reply(`${name}: pesan tes dikirim ke ${number}.`);
      } catch (err) {
        await reply(
          `${name}: gagal mengirim pesan tes. ${escapeHtml(err instanceof Error ? err.message : String(err))}`,
        );
      }

      return { ok: true };
    }

    if (cmd === '/laporan' || (cmd === 'laporan' && args.length === 0)) {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/laporan',
        args,
        {
          hasValue: false,
          privileged: false,
        },
      );
      if (!target) return { ok: true };
      const dateStr = new Date(Date.now() + 7 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      await this.dailyReportScheduler.sendReportForApp(
        target.appId,
        String(chatId),
        dateStr,
      );
      return { ok: true };
    }

    if (['/ping', 'ping'].includes(lowerText)) {
      await this.telegramChannel.send(
        String(chatId),
        'Ping? 🏓 Pong! CoTE System Bot aktif, siap melakukan apa saja yang telah ditugaskan.',
      );
      return { ok: true };
    }

    if (/^[A-HJKMNP-Z2-9]{8}$/.test(cleanText.toUpperCase())) {
      const appId = await this.channelLinkService.consumeLinkCode(
        cleanText.toUpperCase(),
        'telegram',
        String(chatId),
        fromId ? String(fromId) : undefined,
      );
      if (appId) {
        await this.telegramChannel.send(
          String(chatId),
          'SUKSES! ✅ Berhasil Terhubung! Grup / Chat Room ini sekarang akan terima Update dari CoTE System, berdasarkan yang telah ditugaskan.',
        );
      } else {
        await this.telegramChannel.send(
          String(chatId),
          'Maaf! ❌ Kode salah, tidak valid, atau sudah kedaluwarsa. Silahkan coba lagi.',
        );
      }
      return { ok: true };
    }

    if (['/start', '/help', 'help'].includes(lowerText)) {
      await this.telegramChannel.send(
        String(chatId),
        '👋 *Halo! Saya Bot CoTE System.*\n\n' +
          'Saya bisa bantu kirim laporan harian & notifikasi toko.\n\n' +
          '📌 *Perintah yang tersedia:*\n' +
          '• `/ping` - Cek status bot\n' +
          '• `/laporan` - Kirim laporan harian sekarang\n' +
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
  } */

    // V3
    const fromId = update.message?.from?.id;
    const [rawCmd, ...args] = cleanText.split(/\s+/);
    const cmd = rawCmd.toLowerCase();
    const reply = (message: string) =>
      this.telegramChannel.send(String(chatId), message);

    if (cmd === '/usaha') {
      const apps = await this.channelLinkService.findAppsByChatId(
        'telegram',
        String(chatId),
      );
      await reply(
        apps.length === 0
          ? botMessages.chatNotLinked()
          : botMessages.businessList(apps.map((a) => a.name)),
      );
      return { ok: true };
    }

    if (cmd === '/unlink') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/unlink',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      await this.channelLinkService.unlink(target.appId, 'telegram', {
        telegramUserId: fromId ? String(fromId) : null,
      });
      await reply(botMessages.unlinked(target.name));
      return { ok: true };
    }

    if (cmd === '/waauto') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/waauto',
        args,
        {
          hasValue: true,
          exampleValue: 'on',
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      const value = target.value?.toLowerCase();
      if (value !== 'on' && value !== 'off') {
        await reply(botMessages.waAutoFormat());
        return { ok: true };
      }
      if (value === 'on') {
        const instanceName = await this.appSettingsService.getValue<string>(
          target.appId,
          'whatsapp_instance_name',
        );
        if (!instanceName) {
          await reply(botMessages.waNotConnected(target.name));
          return { ok: true };
        }
      }
      const before = await this.appSettingsService.getValue<boolean>(
        target.appId,
        'wa_auto_send_order_status',
        false,
      );
      await this.appSettingsService.upsert(target.appId, {
        key: 'wa_auto_send_order_status',
        value: value === 'on',
      });
      await this.auditSetting(
        target.appId,
        fromId,
        { wa_auto_send_order_status: before },
        { wa_auto_send_order_status: value === 'on' },
      );
      await reply(
        value === 'on'
          ? botMessages.waAutoOn(target.name)
          : botMessages.waAutoOff(target.name),
      );
      return { ok: true };
    }

    if (cmd === '/wareportto') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/wareportto',
        args,
        {
          hasValue: true,
          exampleValue: '628xxxxxxxxxx',
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      if (!target.value || !/^\d{8,15}$/.test(target.value)) {
        await reply(botMessages.waReportToFormat());
        return { ok: true };
      }
      const before = await this.appSettingsService.getValue<string>(
        target.appId,
        SETTINGS_KEYS.REPORT_WHATSAPP_NUMBER,
      );
      await this.appSettingsService.upsert(target.appId, {
        key: SETTINGS_KEYS.REPORT_WHATSAPP_NUMBER,
        value: target.value,
      });
      await this.auditSetting(
        target.appId,
        fromId,
        /* { whatsapp_report_number: before == null ? null : String(before) },
        { whatsapp_report_number: target.value }, */
        { report_whatsapp_number: before == null ? null : String(before) },
        { report_whatsapp_number: target.value },
      );
      await reply(botMessages.waReportToSet(target.name, target.value));
      return { ok: true };
    }

    if (cmd === '/waconnect') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/waconnect',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      try {
        const { instanceName, qrcodeBase64, alreadyConnected } =
          await this.whatsappConnectService.connect(target.appId, {
            telegramUserId: fromId ? String(fromId) : null,
          });
        if (alreadyConnected) {
          await reply(botMessages.waAlreadyConnected(target.name));
          return { ok: true };
        }
        if (!qrcodeBase64) {
          await reply(botMessages.waInstanceNoQr(target.name, instanceName));
          return { ok: true };
        }
        await this.telegramChannel.sendPhoto(
          String(chatId),
          qrcodeBase64,
          botMessages.waQrCaption(target.name),
        );
      } catch (err) {
        await reply(
          botMessages.waConnectFailed(
            err instanceof Error ? err.message : String(err),
          ),
        );
      }
      return { ok: true };
    }

    if (cmd === '/wadisconnect') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/wadisconnect',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      try {
        const { disconnected } = await this.whatsappConnectService.disconnect(
          target.appId,
          { telegramUserId: fromId ? String(fromId) : null },
        );
        await reply(
          disconnected
            ? botMessages.waDisconnected(target.name)
            : botMessages.waNothingToDisconnect(target.name),
        );
      } catch (err) {
        await reply(
          botMessages.waDisconnectFailed(
            err instanceof Error ? err.message : String(err),
          ),
        );
      }
      return { ok: true };
    }

    if (cmd === '/watest') {
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/watest',
        args,
        {
          hasValue: false,
          privileged: true,
        },
      );
      if (!target) return { ok: true };
      const instanceName = await this.appSettingsService.getValue<string>(
        target.appId,
        'whatsapp_instance_name',
      );
      const number =
        (await this.appSettingsService.getValue<string>(
          target.appId,
          SETTINGS_KEYS.REPORT_WHATSAPP_NUMBER,
        )) ??
        (await this.appSettingsService.getValue<string>(
          target.appId,
          'whatsapp_report_number',
        ));
      if (!instanceName) {
        await reply(botMessages.waNotConnected(target.name));
        return { ok: true };
      }
      if (!number) {
        await reply(botMessages.waTestNoReportNumber(target.name));
        return { ok: true };
      }
      try {
        await this.channelDispatcher.send(
          'whatsapp',
          String(number),
          botMessages.waTestMessage(),
          { instanceName },
        );
        await reply(botMessages.waTestSent(target.name, String(number)));
      } catch (err) {
        await reply(
          botMessages.waTestFailed(
            target.name,
            err instanceof Error ? err.message : String(err),
          ),
        );
      }
      return { ok: true };
    }

    // if (cmd === '/laporan' || (cmd === 'laporan' && args.length === 0)) {
    if (
      ['/laporan', '/harian', '/daily'].includes(cmd) ||
      (cmd === 'laporan' && args.length === 0)
    ) {
      const wantsYesterday = /^(kemarin|yesterday)$/i.test(
        args[args.length - 1] ?? '',
      );
      const selectorArgs = wantsYesterday ? args.slice(0, -1) : args;
      const target = await this.resolveForCommand(
        chatId,
        fromId,
        '/laporan',
        // args,
        selectorArgs,
        {
          hasValue: false,
          privileged: false,
        },
      );
      if (!target) return { ok: true };

      // V1
      /* const dateStr = new Date(Date.now() + 7 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      await this.dailyReportScheduler.sendReportForApp(
        target.appId,
        String(chatId),
        dateStr,
      ); */

      await this.commandService.tryHandle(
        {
          appId: target.appId,
          // linked chat members may request the report (existing behavior)
          role: APP_ROLES.OWNER,
          channel: 'telegram',
          conversationKey: `${target.appId}:telegram:${chatId}`,
          text: wantsYesterday ? 'laporan kemarin' : 'laporan',
          prefix: '/',
        },
        reply,
      );
      return { ok: true };
    }

    if (['/ping', 'ping'].includes(lowerText)) {
      await reply(botMessages.ping());
      return { ok: true };
    }

    if (/^[A-HJKMNP-Z2-9]{8}$/.test(cleanText.toUpperCase())) {
      const appId = await this.channelLinkService.consumeLinkCode(
        cleanText.toUpperCase(),
        'telegram',
        String(chatId),
        fromId ? String(fromId) : undefined,
      );
      await reply(appId ? botMessages.linkSuccess() : botMessages.linkFailed());
      return { ok: true };
    }

    // if (['/start', '/help', 'help'].includes(lowerText)) {
    if (
      ['/start', '/help', 'help', '/bantuan', 'bantuan'].includes(lowerText)
    ) {
      const { everyone, ownerOnly } = helpTelegramSections();
      await reply(botMessages.help(everyone, ownerOnly));
      return { ok: true };
    }

    if (['halo', 'hai', 'hi', 'p', 'halo bot', 'bot'].includes(lowerText)) {
      await reply(botMessages.greeting());
      return { ok: true };
    }

    return { ok: true };
  }
}
