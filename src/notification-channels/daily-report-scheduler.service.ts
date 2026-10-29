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
  agentMessages,
  DailyReportData,
  dailyReportTelegram,
  dailyReportWhatsapp,
  opsMessages,
} from 'src/common/templates/message-templates';
import { ConversationMemoryService } from 'src/agent/conversation-memory.service';
import { normalizePhone, parseNumbers } from 'src/common/utils/phone.util';
import { AgentBriefingService } from 'src/agent/agent-briefing.service';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';
import { WhatsappConnectService } from './whatsapp-connect.service';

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
    private memory: ConversationMemoryService,
    private whatsappConnect: WhatsappConnectService,
  ) {}

  // reports whose WhatsApp delivery failed, retried every 10 minutes for up to 3 hours
  private pendingWa = new Map<
    string,
    { dateStr: string; since: number; name: string }
  >();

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

    /* const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const yesterday = new Date(nowWib);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const dateStr = yesterday.toISOString().slice(0, 10); */
    const dateStr = this.reportDate('yesterday');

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
          retry: true,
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
  /* async sendReportForApp(
    appId: string,
    chatId: string | null,
    dateStr: string,
    options?: { includeWhatsapp?: boolean; retry?: boolean },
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
    await this.channelDispatcher.send('telegram', chatId, text); **

    // V2
    // const lastWeek = new Date(`${dateStr}T00:00:00+07:00`);
    const lastWeek = new Date(`${dateStr}T12:00:00Z`);
    lastWeek.setUTCDate(lastWeek.getUTCDate() - 7);
    const lastWeekStr = lastWeek.toISOString().slice(0, 10);

    // const [orderData, cashFlow, netProfit, lastWeekSummary, topItems] =
    const [
      orderData,
      cashFlow,
      netProfit,
      lastWeekSummary,
      topItems,
      paymentBreakdown,
    ] = await Promise.all([
      this.ordersReportsService.getDailyReportOrders(appId, dateStr),
      this.transactionsReportsService.getDailyReportCashFlow(appId, dateStr),
      this.netProfitService.getNetProfit(appId, dateStr, dateStr),
      this.ordersReportsService.getSummary(appId, lastWeekStr, lastWeekStr),
      this.ordersReportsService.getTopItems(appId, dateStr, dateStr),
      this.transactionsReportsService.getPaymentMethodBreakdown(
        appId,
        dateStr,
        dateStr,
      ),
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
      ); **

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

    const paymentMethods = paymentBreakdown.data.in.map((m) => ({
      method: m.method === 'UNKNOWN' ? '' : m.method,
      amount: m.totalAmount,
    }));
    const methodsTotal = paymentMethods.reduce((s, m) => s + m.amount, 0);
    const consistent = Math.abs(methodsTotal - cashFlow.data.totalIn) <= 1;
    if (!consistent) {
      this.logger.warn(
        `Payment method breakdown omitted for app ${appId}: methods total ${methodsTotal} differs from cash in ${cashFlow.data.totalIn}`,
      );
    }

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
      paymentMethods: consistent ? paymentMethods : [],
    };

    // V1
    /* await this.channelDispatcher.send(
      'telegram',
      chatId,
      `🏪 <b>${escapeHtml(businessName)}</b>\n${text}`,
    ); **

    const attempts = options?.retry ? 3 : 1;

    // V2
    if (chatId) {
      /* await this.channelDispatcher.send(
        'telegram',
        chatId,
        // `🏪 <b>${escapeHtml(businessName)}</b>\n${text}`,
        dailyReportTelegram(reportData),
      ); **
      await this.sendChannel('telegram', appId, attempts, () =>
        this.channelDispatcher.send(
          'telegram',
          chatId,
          dailyReportTelegram(reportData),
          options?.retry ? { strict: 'true' } : undefined,
        ),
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
      });

      await this.channelDispatcher.send(
        'whatsapp',
        String(waPhone[0].value).replace(/^"|"$/g, ''),
        // dailyReportWhatsapp(reportData),
        aiText ?? dailyReportWhatsapp(reportData),
        { instanceName: String(waInstance[0].value).replace(/^"|"$/g, '') },
      ); **

      // const waText = aiText ?? dailyReportWhatsapp(reportData);
      // await this.sendChannel('whatsapp', appId, attempts, () =>
      const recipient = String(waPhone[0].value).replace(/^"|"$/g, '');
      const owners = parseNumbers(
        await this.appSettingsService.getValue(
          appId,
          SETTINGS_KEYS.OWNER_WHATSAPP_NUMBER,
        ),
      );
      const toOwner = owners.includes(normalizePhone(recipient));
      const body = aiText ?? dailyReportWhatsapp(reportData);
      const hint = toOwner
        ? await this.briefingHint(appId, dateStr, kind)
        : null;
      const waText = hint ? `${body}\n\n${hint}` : body;
      const sent = await this.sendChannel('whatsapp', appId, attempts, () =>
        this.channelDispatcher.send(
          'whatsapp',
          // String(waPhone[0].value).replace(/^"|"$/g, ''),
          recipient,
          waText,
          { instanceName: String(waInstance[0].value).replace(/^"|"$/g, '') },
        ),
      );
      // let the owner reply with /cote and be understood
      if (sent && toOwner) {
        this.memory.seed(
          `${appId}:${normalizePhone(recipient)}`,
          waText.slice(0, 3000),
        );
      }
    } else if (options?.includeWhatsapp) {
      this.logger.log(
        `Daily report WhatsApp skipped for app ${appId}: whatsapp_instance_name or whatsapp_report_number not set`,
      );
    }
  } */

  /** YYYY-MM-DD in WIB, same convention as the 07:00 cron */
  reportDate(which: 'today' | 'yesterday'): string {
    const nowWib = new Date(Date.now() + 7 * 60 * 60 * 1000);
    if (which === 'yesterday') nowWib.setUTCDate(nowWib.getUTCDate() - 1);
    return nowWib.toISOString().slice(0, 10);
  }

  /** report numbers for one day; null when there is nothing to report */
  async buildReportData(
    appId: string,
    dateStr: string,
  ): Promise<DailyReportData | null> {
    const lastWeek = new Date(`${dateStr}T12:00:00Z`);
    lastWeek.setUTCDate(lastWeek.getUTCDate() - 7);
    const lastWeekStr = lastWeek.toISOString().slice(0, 10);

    const [
      orderData,
      cashFlow,
      netProfit,
      lastWeekSummary,
      topItems,
      paymentBreakdown,
    ] = await Promise.all([
      this.ordersReportsService.getDailyReportOrders(appId, dateStr),
      this.transactionsReportsService.getDailyReportCashFlow(appId, dateStr),
      this.netProfitService.getNetProfit(appId, dateStr, dateStr),
      this.ordersReportsService.getSummary(appId, lastWeekStr, lastWeekStr),
      this.ordersReportsService.getTopItems(appId, dateStr, dateStr),
      this.transactionsReportsService.getPaymentMethodBreakdown(
        appId,
        dateStr,
        dateStr,
      ),
    ]);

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
      return null;
    }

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

    const paymentMethods = paymentBreakdown.data.in.map((m) => ({
      method: m.method === 'UNKNOWN' ? '' : m.method,
      amount: m.totalAmount,
    }));
    const methodsTotal = paymentMethods.reduce((s, m) => s + m.amount, 0);
    const consistent = Math.abs(methodsTotal - cashFlow.data.totalIn) <= 1;
    if (!consistent) {
      this.logger.warn(
        `Payment method breakdown omitted for app ${appId}: methods total ${methodsTotal} differs from cash in ${cashFlow.data.totalIn}`,
      );
    }

    return {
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
      paymentMethods: consistent ? paymentMethods : [],
    };
  }

  /** WhatsApp text: AI briefing when enabled for the tenant, otherwise the template */
  async renderWhatsapp(appId: string, data: DailyReportData): Promise<string> {
    const ai = await this.agentBriefing.compose(
      appId,
      data as unknown as Record<string, unknown>,
    );
    return ai ?? dailyReportWhatsapp(data);
  }

  async sendReportForApp(
    appId: string,
    chatId: string | null,
    dateStr: string,
    options?: {
      includeWhatsapp?: boolean;
      retry?: boolean;
      retryLater?: boolean;
    },
  ) {
    const reportData = await this.buildReportData(appId, dateStr);
    if (!reportData) return;
    const attempts = options?.retry ? 3 : 1;

    if (chatId) {
      await this.sendChannel('telegram', appId, attempts, () =>
        this.channelDispatcher.send(
          'telegram',
          chatId,
          dailyReportTelegram(reportData),
          options?.retry ? { strict: 'true' } : undefined,
        ),
      );
    }

    /* const waInstance = await this.db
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

    if (options?.includeWhatsapp && waInstance[0]?.value && waPhone[0]?.value) {
      const recipient = String(waPhone[0].value).replace(/^"|"$/g, '');
      const owners = parseNumbers(
        await this.appSettingsService.getValue(
          appId,
          SETTINGS_KEYS.OWNER_WHATSAPP_NUMBER,
        ),
      );
      const toOwner = owners.includes(normalizePhone(recipient));
      const body = await this.renderWhatsapp(appId, reportData);
      const hint = toOwner
        ? await this.briefingHint(appId, dateStr, reportData.kind)
        : null;
      const waText = hint ? `${body}\n\n${hint}` : body;
      const sent = await this.sendChannel('whatsapp', appId, attempts, () =>
        this.channelDispatcher.send('whatsapp', recipient, waText, {
          instanceName: String(waInstance[0].value).replace(/^"|"$/g, ''),
        }),
      );
      // let the owner reply with /cote and be understood
      if (sent && toOwner) {
        this.memory.seed(
          `${appId}:${normalizePhone(recipient)}`,
          waText.slice(0, 3000),
        );
      }
    } else if (options?.includeWhatsapp) {
      this.logger.log(
        `Daily report WhatsApp skipped for app ${appId}: whatsapp_instance_name or whatsapp_report_number not set`,
      );
    }
  } */

    const settingRows = await this.db
      .select({ key: schema.appSettings.key, value: schema.appSettings.value })
      .from(schema.appSettings)
      .where(
        and(
          eq(schema.appSettings.appId, appId),
          inArray(schema.appSettings.key, [
            'whatsapp_instance_name',
            SETTINGS_KEYS.REPORT_WHATSAPP_NUMBER,
            'whatsapp_report_number', // old name, read until the rename migration is done
          ]),
        ),
      );
    const settingOf = (key: string) =>
      settingRows.find((r) => r.key === key)?.value;
    const clean = (v: unknown) => String(v).replace(/^"|"$/g, '');
    const rawInstance = settingOf('whatsapp_instance_name');
    const rawPhone =
      settingOf(SETTINGS_KEYS.REPORT_WHATSAPP_NUMBER) ??
      settingOf('whatsapp_report_number');

    if (options?.includeWhatsapp && rawInstance && rawPhone) {
      const instanceName = clean(rawInstance);
      const recipient = clean(rawPhone);

      // check the connection first: no point writing the report (an AI call) for a dead instance
      const ready = await this.whatsappConnect.ensureConnected(appId, {
        heal: !options?.retryLater,
      });
      if (!ready) {
        this.queueWhatsapp(
          appId,
          dateStr,
          reportData.businessName,
          instanceName,
        );
        return;
      }

      const owners = parseNumbers(
        await this.appSettingsService.getValue(
          appId,
          SETTINGS_KEYS.OWNER_WHATSAPP_NUMBER,
        ),
      );
      const toOwner = owners.includes(normalizePhone(recipient));
      const body = await this.renderWhatsapp(appId, reportData);
      const hint = toOwner
        ? await this.briefingHint(appId, dateStr, reportData.kind)
        : null;
      const waText = hint ? `${body}\n\n${hint}` : body;

      const sent = await this.sendChannel('whatsapp', appId, attempts, () =>
        this.channelDispatcher.send('whatsapp', recipient, waText, {
          instanceName,
        }),
      );
      if (!sent) {
        this.queueWhatsapp(
          appId,
          dateStr,
          reportData.businessName,
          instanceName,
        );
        return;
      }

      if (this.pendingWa.delete(appId)) {
        void this.alertOps(opsMessages.waRecovered(reportData.businessName));
      }
      // let the owner reply with /cote and be understood
      if (toOwner) {
        this.memory.seed(
          `${appId}:${normalizePhone(recipient)}`,
          waText.slice(0, 3000),
        );
      }
    } else if (options?.includeWhatsapp) {
      this.logger.log(
        `Daily report WhatsApp skipped for app ${appId}: whatsapp_instance_name or report number not set`,
      );
    }
  }

  private async sendChannel(
    label: string,
    appId: string,
    attempts: number,
    send: () => Promise<unknown>,
  ): Promise<boolean> {
    const delaysMs = [0, 30_000, 120_000];
    for (let i = 0; i < attempts; i++) {
      if (delaysMs[i]) await new Promise((r) => setTimeout(r, delaysMs[i]));
      try {
        await send();
        return true;
      } catch (err) {
        // manual trigger (/laporan): report the failure to the caller as before
        if (attempts === 1) throw err;
        this.logger.warn(
          `Daily report ${label} failed for app ${appId} (attempt ${i + 1}/${attempts}): ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
    this.logger.error(
      `Daily report ${label} gave up for app ${appId} after ${attempts} attempts`,
    );
    return false;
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

  private queueWhatsapp(
    appId: string,
    dateStr: string,
    name: string,
    instance: string,
  ): void {
    if (this.pendingWa.has(appId)) return;
    this.pendingWa.set(appId, { dateStr, since: Date.now(), name });
    this.logger.warn(
      `WhatsApp report for app ${appId} queued: instance ${instance} is not delivering`,
    );
    void this.alertOps(opsMessages.waDown(name, instance));
  }

  /** operator alert on Telegram; only when OPS_ALERT_TELEGRAM_CHAT_ID is set */
  private async alertOps(text: string): Promise<void> {
    const chatId = this.config.get<string>('OPS_ALERT_TELEGRAM_CHAT_ID');
    if (!chatId) return;
    await this.channelDispatcher
      .send('telegram', chatId, text)
      .catch(() => undefined);
  }

  @Cron('*/10 * * * *', { timeZone: APP_TIMEZONE })
  async retryPendingWhatsapp() {
    if (this.pendingWa.size === 0 || !isProduction(this.config)) return;
    for (const [appId, item] of [...this.pendingWa]) {
      if (Date.now() - item.since > 3 * 60 * 60 * 1000) {
        this.pendingWa.delete(appId);
        this.logger.error(
          `WhatsApp report for app ${appId} dropped after 3 hours without delivery`,
        );
        void this.alertOps(opsMessages.waGaveUp(item.name));
        continue;
      }
      try {
        // Telegram was already sent in the morning run, so only WhatsApp here
        await this.sendReportForApp(appId, null, item.dateStr, {
          includeWhatsapp: true,
          retryLater: true,
        });
      } catch (err) {
        this.logger.warn(
          `WhatsApp retry failed for app ${appId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }
  }

  /** short nudge to use the assistant: every N days, stateless (N from app setting, 0 = off) */
  private async briefingHint(
    appId: string,
    dateStr: string,
    kind: 'BUSINESS' | 'PERSONAL',
  ): Promise<string | null> {
    const days = Number(
      await this.appSettingsService.getValue<number>(
        appId,
        SETTINGS_KEYS.AGENT_BRIEFING_HINT_DAYS,
        3,
      ),
    );
    if (!Number.isFinite(days) || days <= 0) return null;
    const dayNumber = Math.floor(Date.parse(dateStr) / 86_400_000);
    if (dayNumber % days !== 0) return null;

    const prefix =
      String(
        (await this.appSettingsService.getValue<string>(
          appId,
          SETTINGS_KEYS.AGENT_TRIGGER_PREFIX,
          '/cote',
        )) ?? '/cote',
      ).trim() || '/cote';
    return agentMessages.briefingHint(prefix, kind);
  }
}
