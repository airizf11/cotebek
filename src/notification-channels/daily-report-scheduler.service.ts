// cotebek/src/notification-channels/daily-report-scheduler.service.ts
import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DRIZZLE } from 'src/database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from 'src/database/schema';
import { eq, and, inArray } from 'drizzle-orm';
import { OrdersReportsService } from 'src/reports/orders-reports.service';
import { APP_TIMEZONE } from 'src/common/utils/timezone.util';
import { ChannelDispatcherService } from './channel-dispatcher.service';
import { NetProfitService } from 'src/reports/net-profit.service';
import { TransactionsReportsService } from 'src/reports/transactions-reports.service';
import { ConfigService } from '@nestjs/config';
import { isProduction } from 'src/common/utils/env.util';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import {
  dailyReportTelegram,
  dailyReportWhatsapp,
} from 'src/common/templates/message-templates';
import { AgentBriefingService } from 'src/agent/agent-briefing.service';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';

/* const STATUS_LABEL: Record<string, string> = {
  RECEIVED: 'Diterima',
  IN_PROCESS: 'Diproses',
  READY: 'Siap diambil',
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function rupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
} */

@Injectable()
export class DailyReportSchedulerService {
  private readonly logger = new Logger(DailyReportSchedulerService.name);

  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    // private telegramService: TelegramService,
    private channelDispatcher: ChannelDispatcherService,
    private ordersReportsService: OrdersReportsService,
    private transactionsReportsService: TransactionsReportsService,
    private netProfitService: NetProfitService,
    private config: ConfigService,
    private appSettingsService: AppSettingsService,
    private agentBriefing: AgentBriefingService,
  ) {}

  @Cron('0 7 * * *', { timeZone: APP_TIMEZONE })
  async sendDailyReports() {
    if (!isProduction(this.config)) {
      this.logger.log('Daily reports skipped: not running in production mode.');
      return;
    }

    // V1
    /* const links = await this.db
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

    if (links.length === 0) return; */

    // V2
    const rows = await this.db
      .select({
        appId: schema.appSettings.appId,
        key: schema.appSettings.key,
        value: schema.appSettings.value,
      })
      .from(schema.appSettings)
      .innerJoin(schema.apps, eq(schema.appSettings.appId, schema.apps.id))
      .where(
        and(
          inArray(schema.appSettings.key, [
            'telegram_chat_id',
            'whatsapp_instance_name',
          ]),
          eq(schema.apps.isActive, true),
        ),
      );

    if (rows.length === 0) return;

    const chatByApp = new Map<string, string | null>();
    for (const r of rows) {
      if (!chatByApp.has(r.appId)) chatByApp.set(r.appId, null);
      if (r.key === 'telegram_chat_id') {
        chatByApp.set(r.appId, String(r.value).replace(/^"|"$/g, ''));
      }
    }

    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const yesterday = new Date(nowWib);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const dateStr = yesterday.toISOString().slice(0, 10);

    // for (const link of links) {
    for (const [appId, chatId] of chatByApp) {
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
        // await this.sendReportForApp(link.appId, String(link.chatId), dateStr);

        // V3
        await this.sendReportForApp(appId, chatId, dateStr, {
          includeWhatsapp: true,
        });
      } catch (err) {
        this.logger.error(
          // `Failed daily report for app ${link.appId}`,
          `Failed daily report for app ${appId}`,
          err instanceof Error ? err.stack : String(err),
        );
      }
    }
  }

  // async sendReportForApp(appId: string, chatId: string, dateStr: string) {
  async sendReportForApp(
    appId: string,
    chatId: string | null,
    dateStr: string,
    options?: { includeWhatsapp?: boolean },
  ) {
    // V1
    /* const summary = await this.ordersReportsService.getSummary(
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
    await this.channelDispatcher.send('telegram', chatId, text); */

    // V2
    // const lastWeek = new Date(`${dateStr}T00:00:00+07:00`);
    const lastWeek = new Date(`${dateStr}T12:00:00Z`);
    lastWeek.setUTCDate(lastWeek.getUTCDate() - 7);
    const lastWeekStr = lastWeek.toISOString().slice(0, 10);

    const [orderData, cashFlow, netProfit, lastWeekSummary, topItems] =
      await Promise.all([
        this.ordersReportsService.getDailyReportOrders(appId, dateStr),
        this.transactionsReportsService.getDailyReportCashFlow(appId, dateStr),
        this.netProfitService.getNetProfit(appId, dateStr, dateStr),
        this.ordersReportsService.getSummary(appId, lastWeekStr, lastWeekStr),
        this.ordersReportsService.getTopItems(appId, dateStr, dateStr),
      ]);

    // V1
    /* const { yesterdayOrders, inProcessOrders, unpaidOrders } = orderData.data;
    if (
      yesterdayOrders.length === 0 &&
      inProcessOrders.length === 0 &&
      unpaidOrders.length === 0
    ) {
      this.logger.log(
        `Daily report skipped for app ${appId}: no orders to report`,
      ); */

    // V2
    const businessType = await this.appSettingsService.getValue<string>(
      appId,
      SETTINGS_KEYS.BUSINESS_TYPE,
    );
    const kind: 'BUSINESS' | 'PERSONAL' =
      String(businessType ?? '').toUpperCase() === 'PERSONAL'
        ? 'PERSONAL'
        : 'BUSINESS';

    const { yesterdayOrders, inProcessOrders, unpaidOrders } = orderData.data;
    const hasOrders =
      yesterdayOrders.length + inProcessOrders.length + unpaidOrders.length > 0;
    const hasCash = cashFlow.data.totalIn + cashFlow.data.totalOut > 0;
    if (kind === 'PERSONAL' ? !hasCash : !hasOrders) {
      this.logger.log(
        `Daily report skipped for app ${appId}: nothing to report`,
      );
      return;
    }

    // get nama usaha
    const [appRow] = await this.db
      .select({ name: schema.apps.name })
      .from(schema.apps)
      .where(eq(schema.apps.id, appId))
      .limit(1);
    const businessName =
      (await this.appSettingsService.getValue<string>(
        appId,
        'business_name',
        '',
      )) ||
      appRow?.name ||
      'Usaha';

    // const text = this.buildReportHtml(dateStr, {
    const reportData = {
      kind,
      dateStr,
      businessName,
      revenue: netProfit.data.revenue,
      netProfit: netProfit.data.netProfit,
      totalOrders: yesterdayOrders.length,
      lastWeekRevenue: lastWeekSummary.data.revenue,
      yesterdayOrders,
      inProcessOrders,
      unpaidOrders,
      cashFlow: cashFlow.data,
      topItems: topItems.data,
    };

    // V1
    /* await this.channelDispatcher.send(
      'telegram',
      chatId,
      `🏪 <b>${escapeHtml(businessName)}</b>\n${text}`,
    ); */

    // V2
    if (chatId) {
      await this.channelDispatcher.send(
        'telegram',
        chatId,
        // `🏪 <b>${escapeHtml(businessName)}</b>\n${text}`,
        dailyReportTelegram(reportData),
      );
    }

    const waInstance = await this.db
      .select({ value: schema.appSettings.value })
      .from(schema.appSettings)
      .where(
        and(
          eq(schema.appSettings.appId, appId),
          eq(schema.appSettings.key, 'whatsapp_instance_name'),
        ),
      )
      .limit(1);

    const waPhone = await this.db
      .select({ value: schema.appSettings.value })
      .from(schema.appSettings)
      .where(
        and(
          eq(schema.appSettings.appId, appId),
          eq(schema.appSettings.key, 'whatsapp_report_number'),
        ),
      )
      .limit(1);

    // if (waInstance[0]?.value && waPhone[0]?.value) {
    if (options?.includeWhatsapp && waInstance[0]?.value && waPhone[0]?.value) {
      // AI text when enabled for this tenant; null means use the template
      const aiText = await this.agentBriefing.compose(appId, reportData);
      /* const waText = this.buildReportWhatsappText(dateStr, {
        revenue: netProfit.data.revenue,
        netProfit: netProfit.data.netProfit,
        totalOrders: yesterdayOrders.length,
        unpaidCount: unpaidOrders.length,
        unpaidTotal: unpaidOrders.reduce((s, o) => s + o.finalAmount, 0),
        cashFlow: cashFlow.data,
      }); */

      await this.channelDispatcher.send(
        'whatsapp',
        String(waPhone[0].value).replace(/^"|"$/g, ''),
        // `🏪 *${businessName.replace(/\*/g, '')}*\n${waText}`,
        // dailyReportWhatsapp(reportData),
        aiText ?? dailyReportWhatsapp(reportData),
        { instanceName: String(waInstance[0].value).replace(/^"|"$/g, '') },
      );
    } else if (options?.includeWhatsapp) {
      this.logger.log(
        `Daily report WhatsApp skipped for app ${appId}: whatsapp_instance_name or whatsapp_report_number not set`,
      );
    }
  }

  /* private buildReportHtml(
    dateStr: string,
    r: {
      revenue: number;
      netProfit: number;
      totalOrders: number;
      lastWeekRevenue: number;
      yesterdayOrders: Array<{
        orderNumber: string;
        customerName: string;
        finalAmount: number;
        paymentStatus: string;
      }>;
      inProcessOrders: Array<{
        orderNumber: string;
        customerName: string;
        status: string;
      }>;
      unpaidOrders: Array<{
        orderNumber: string;
        customerName: string;
        finalAmount: number;
      }>;
      cashFlow: {
        totalIn: number;
        totalOut: number;
        topExpenses: Array<{ description: string; amount: number }>;
      };
      topItems: Array<{ itemName: string; totalSold: number }>;
    },
  ): string {
    const MAX_ROWS = 8;
    const list = <T>(items: T[], render: (item: T) => string): string => {
      const shown = items.slice(0, MAX_ROWS).map(render).join('\n');
      const rest = items.length - MAX_ROWS;
      return rest > 0 ? `${shown}\n+${rest} lainnya` : shown;
    };

    let growthLine = '';
    if (r.lastWeekRevenue > 0) {
      const pct = Math.round(
        ((r.revenue - r.lastWeekRevenue) / r.lastWeekRevenue) * 100,
      );
      growthLine = ` (${pct >= 0 ? '▲' : '▼'}${Math.abs(pct)}% dari minggu lalu)`;
    }

    const unpaidTotal = r.unpaidOrders.reduce((s, o) => s + o.finalAmount, 0);

    const sections = [
      `📊 <b>Laporan Harian</b>\n${dateStr}`,
      `<b>Ringkasan</b>\nOmzet ${rupiah(r.revenue)}${growthLine}\nLaba bersih ${rupiah(r.netProfit)}\nOrder ${r.totalOrders} · belum lunas ${r.unpaidOrders.length}`,
    ];

    if (r.yesterdayOrders.length > 0) {
      sections.push(
        `<b>Order kemarin (${r.yesterdayOrders.length})</b>\n` +
          list(
            r.yesterdayOrders,
            (o) =>
              `• ${o.orderNumber} · ${escapeHtml(o.customerName)} · ${rupiah(o.finalAmount)} · ${o.paymentStatus === 'PAID' ? 'Lunas' : 'Belum lunas'}`,
          ),
      );
    }

    if (r.inProcessOrders.length > 0) {
      sections.push(
        `<b>Sedang diproses (${r.inProcessOrders.length})</b>\n` +
          list(
            r.inProcessOrders,
            (o) =>
              `• ${o.orderNumber} · ${escapeHtml(o.customerName)} · ${STATUS_LABEL[o.status] ?? o.status}`,
          ),
      );
    }

    sections.push(
      `<b>Kas kemarin</b>\nMasuk ${rupiah(r.cashFlow.totalIn)} · Keluar ${rupiah(r.cashFlow.totalOut)}` +
        (r.cashFlow.topExpenses.length > 0
          ? `\nKeluar terbesar: ${r.cashFlow.topExpenses.map((e) => `${escapeHtml(e.description)} ${rupiah(e.amount)}`).join(', ')}`
          : ''),
    );

    if (r.unpaidOrders.length > 0) {
      sections.push(
        `<b>Belum lunas (${r.unpaidOrders.length} order · ${rupiah(unpaidTotal)})</b>\n` +
          list(
            r.unpaidOrders,
            (o) =>
              `• ${o.orderNumber} · ${escapeHtml(o.customerName)} · ${rupiah(o.finalAmount)}`,
          ),
      );
    }

    if (r.topItems.length > 0) {
      sections.push(
        `<b>Terlaris</b>\n${r.topItems
          .slice(0, 3)
          .map((i) => `${escapeHtml(i.itemName)} (${i.totalSold})`)
          .join(', ')}`,
      );
    }

    return sections.join('\n\n');
  }

  private buildReportWhatsappText(
    dateStr: string,
    r: {
      revenue: number;
      netProfit: number;
      totalOrders: number;
      unpaidCount: number;
      unpaidTotal: number;
      cashFlow: { totalIn: number; totalOut: number };
    },
  ): string {
    return (
      `📊 *Laporan Harian*\n${dateStr}\n\n` +
      `Omzet: ${rupiah(r.revenue)}\n` +
      `Laba bersih: ${rupiah(r.netProfit)}\n` +
      `Order: ${r.totalOrders} · belum lunas: ${r.unpaidCount} (${rupiah(r.unpaidTotal)})\n\n` +
      `Kas masuk: ${rupiah(r.cashFlow.totalIn)}\n` +
      `Kas keluar: ${rupiah(r.cashFlow.totalOut)}`
    );
  } */
}
