// cotebek/src/notification-channels/daily-report-scheduler.service.ts
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';
import { eq, and } from 'drizzle-orm';
import { OrdersReportsService } from 'src/reports/orders-reports.service';
import { APP_TIMEZONE } from 'src/common/utils/timezone.util';
import { ChannelDispatcherService } from './channel-dispatcher.service';

@Injectable()
export class DailyReportSchedulerService {
  private readonly logger = new Logger(DailyReportSchedulerService.name);

  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    // private telegramService: TelegramService,
    private channelDispatcher: ChannelDispatcherService,
    private ordersReportsService: OrdersReportsService,
  ) {}

  @Cron('0 7 * * *', { timeZone: APP_TIMEZONE })
  async sendDailyReports() {
    const links = await this.db
      .select({
        appId: schema.appSettings.appId,
        chatId: schema.appSettings.value,
        appName: schema.apps.name,
      })
      .from(schema.appSettings)
      .innerJoin(schema.apps, eq(schema.appSettings.appId, schema.apps.id))
      .where(
        and(
          eq(schema.appSettings.key, 'telegram_chat_id'),
          eq(schema.apps.isActive, true),
        ),
      );

    if (links.length === 0) return;

    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const yesterday = new Date(nowWib);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const dateStr = yesterday.toISOString().slice(0, 10);

    for (const link of links) {
      try {
        // V1
        /* const summary = await this.ordersReportsService.getSummary(
          link.appId,
          dateStr,
          dateStr,
        );
        const { revenue, cogs, grossProfit, totalOrders } = summary.data;

        const text =
          `📊 *Laporan Harian — ${String(link.appName)}*\n` +
          `${dateStr}\n\n` +
          `Order: ${totalOrders}\n` +
          `Omzet: Rp${revenue.toLocaleString('id-ID')}\n` +
          `COGS: Rp${cogs.toLocaleString('id-ID')}\n` +
          `Laba Kotor: Rp${grossProfit.toLocaleString('id-ID')}`;

        await this.telegramService.sendMessage(String(link.chatId), text); */

        // V2
        await this.sendReportForApp(link.appId, String(link.chatId), dateStr);
      } catch (err) {
        this.logger.error(
          `Failed daily report for app ${link.appId}`,
          err instanceof Error ? err.stack : String(err),
        );
      }
    }
  }

  async sendReportForApp(appId: string, chatId: string, dateStr: string) {
    const summary = await this.ordersReportsService.getSummary(
      appId,
      dateStr,
      dateStr,
    );
    const { revenue, cogs, grossProfit, totalOrders } = summary.data;
    const text =
      `📊 *Laporan Harian*\n${dateStr}\n\n` +
      `Order: ${totalOrders}\nOmzet: Rp${revenue.toLocaleString('id-ID')}\n` +
      `COGS: Rp${cogs.toLocaleString('id-ID')}\nLaba Kotor: Rp${grossProfit.toLocaleString('id-ID')}`;
    // await this.telegramService.sendMessage(chatId, text);
    await this.channelDispatcher.send('telegram', chatId, text);
  }
}
