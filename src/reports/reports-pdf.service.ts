// cotebek/src/reports/reports-pdf.service.ts
import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';

import { OrdersReportsService } from './orders-reports.service';
import { TransactionsReportsService } from './transactions-reports.service';
import { NetProfitService } from './net-profit.service';
import {
  BRAND_MARK,
  SEMANTIC,
  type ReportTheme,
} from '../common/utils/report-theme.util';

type ReportParams = {
  appId: string;
  startDate?: string;
  endDate?: string;
  // businessName?: string;
  theme: ReportTheme;
};

type Summary = {
  revenue: number;
  cogs: number;
  grossProfit: number;
  totalOrders: number;
};

type TopItem = {
  itemName: string;
  totalSold: number;
  unit?: string | null;
};

type TrendPoint = {
  date: string;
  revenue: number;
  profit: number;
  orderCount: number;
};

type PaymentMethodStat = {
  method: string;
  count: number;
  percentage: string;
};

type PromoBudget = {
  totalDiscount: number;
  ordersWithPromo: number;
  discountPercentage: string;
};

type NetProfit = {
  revenue: number;
  cogs: number;
  grossProfit: number;
  operatingExpense: number;
  depreciationExpense: number;
  netProfit: number;
};

type ExpenseByCategory = {
  category: string;
  total: number;
  count: number;
};

type ReportData = {
  summary: Summary;
  topItems: TopItem[];
  trend: TrendPoint[];
  payments: PaymentMethodStat[];
  promo: PromoBudget;
  netProfit: NetProfit;
  expenseByCategory: ExpenseByCategory[];
  topExpenses: {
    description: string | null;
    txNumber: string | null;
    amount: number;
  }[];
};

@Injectable()
export class ReportsPdfService {
  constructor(
    private readonly ordersReportsService: OrdersReportsService,
    private readonly transactionsReportsService: TransactionsReportsService,
    private readonly netProfitService: NetProfitService,
  ) {}

  async generate(params: ReportParams): Promise<Buffer> {
    const {
      appId,
      startDate,
      endDate,
      // businessName = 'Laporan Bisnis',
      theme,
    } = params;

    const qs = {
      startDate,
      endDate,
    };

    const [
      summaryRes,
      topItemsRes,
      trendRes,
      paymentsRes,
      promoRes,
      netProfitRes,
      expenseRes,
      transactionDetailRes,
    ] = await Promise.all([
      this.ordersReportsService.getSummary(appId, qs.startDate, qs.endDate),

      this.ordersReportsService.getTopItems(appId, qs.startDate, qs.endDate),

      this.ordersReportsService.getSalesTrend(appId, qs.startDate, qs.endDate),

      this.ordersReportsService.getPaymentMethods(
        appId,
        qs.startDate,
        qs.endDate,
      ),

      this.ordersReportsService.getPromoBudget(appId, qs.startDate, qs.endDate),

      this.netProfitService.getNetProfit(appId, qs.startDate, qs.endDate),

      this.transactionsReportsService.getExpenseByCategory(
        appId,
        qs.startDate,
        qs.endDate,
      ),

      this.transactionsReportsService.getTransactionDetail(
        appId,
        qs.startDate,
        qs.endDate,
      ),
    ]);

    const topExpenses = transactionDetailRes.data
      // .filter((t: any) => t.type === 'OUT')
      .filter(
        (t: any) =>
          t.type === 'OUT' &&
          t.category !== 'CAPEX' &&
          t.category !== 'ADJUSTMENT' &&
          t.category !== 'INVENTORY_PURCHASE',
      )
      .sort((a: any, b: any) => b.amount - a.amount)
      .slice(0, 10);

    const data: ReportData = {
      summary: summaryRes.data,
      topItems: topItemsRes.data,
      trend: trendRes.data,
      payments: paymentsRes.data,
      promo: promoRes.data,
      netProfit: netProfitRes.data,
      expenseByCategory: expenseRes.data,
      topExpenses,
    };

    return this.buildPdf(data, theme, startDate, endDate);
  }

  private buildPdf(
    data: ReportData,
    // businessName: string,
    theme: ReportTheme,
    startDate?: string,
    endDate?: string,
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const businessName = theme.businessName;
      const doc = new PDFDocument({
        size: 'A4',
        bufferPages: true,
        margins: {
          top: 48,
          bottom: 52,
          left: 48,
          right: 48,
        },
        info: {
          Title: `Laporan Bisnis — ${businessName}`,
          Author: 'CoTE System',
          Subject: 'Business Performance Report',
          Creator: 'CoTE System',
        },
      });

      const chunks: Buffer[] = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      /*
       * ============================================================
       * DESIGN SYSTEM
       * ============================================================
       *
       * Derived from the application's global palette:
       *
       * Navy / background : #0A192F
       * Gold / primary    : #D88900
       * Blue              : #2563EB
       * Green             : #059669
       * Purple            : #7C3AED
       * Orange            : #EA580C
       * Pink              : #DB2777
       * Text              : #0F172A
       * Muted             : #64748B
       * Border            : #D7E0E9
       * Light surface     : #F1F5F9
       */

      /* const C = {
        navy: '#0A192F',
        navyLight: '#10233D',
        gold: '#D88900',
        goldSoft: '#FFF4D6',

        blue: '#2563EB',
        blueSoft: '#EFF6FF',

        green: '#059669',
        greenSoft: '#ECFDF5',

        purple: '#7C3AED',
        purpleSoft: '#F5F3FF',

        orange: '#EA580C',
        orangeSoft: '#FFF7ED',

        pink: '#DB2777',
        pinkSoft: '#FDF2F8',

        text: '#0F172A',
        muted: '#64748B',
        subtle: '#334155',

        border: '#D7E0E9',
        surface: '#F1F5F9',
        white: '#FFFFFF',

        danger: '#DC2626',
        dangerSoft: '#FEF2F2',
      }; */

      const C: Record<string, string> = {
        ...SEMANTIC,
        navy: theme.colors.primaryDark,
        navyLight: theme.colors.primaryDarkSoft,
        gold: theme.colors.primary,
        goldSoft: theme.colors.primarySoft,
      };

      const money = (value: number) => {
        const rounded = Math.round(value);
        if (rounded === 0) return 'Rp0';

        const formatted = Math.abs(rounded).toLocaleString('id-ID');
        return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
      };

      const moneyShort = (value: number) => {
        const abs = Math.abs(value);

        if (abs >= 1_000_000) {
          return `Rp${(value / 1_000_000).toFixed(1)} jt`;
        }

        if (abs >= 1_000) {
          return `Rp${Math.round(value / 1_000)}k`;
        }

        return money(value);
      };

      const formatDate = (value?: string) => {
        if (!value) return '-';

        const date = new Date(`${value}T00:00:00`);

        return date.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
      };

      const formatShortDate = (value: string) => {
        const date = new Date(`${value}T00:00:00`);

        return date.toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
        });
      };

      const truncate = (value: string, max = 34) =>
        value.length > max ? `${value.slice(0, max - 1)}…` : value;

      const drawText = (
        text: string,
        x: number,
        y: number,
        options: {
          size?: number;
          color?: string;
          font?: string;
          width?: number;
          align?: 'left' | 'center' | 'right';
          // outsideMargin?: boolean;
        } = {},
      ) => {
        // pdfkit creates a phantom page when doc.y is already beyond
        // maxY at call time — reset it; y is always passed explicitly.
        if (doc.y > doc.page.maxY()) doc.y = doc.page.margins.top;

        doc
          .font(options.font ?? 'Helvetica')
          .fontSize(options.size ?? 10)
          .fillColor(options.color ?? C.text)
          .text(text, x, y, {
            width: options.width,
            align: options.align ?? 'left',
            lineBreak: false,
          });
        // if (options.outsideMargin) doc.page.margins.bottom = 52;
      };

      const roundedRect = (
        x: number,
        y: number,
        width: number,
        height: number,
        radius = 10,
        // fill = C.white,
        // stroke = C.border,
        fill: string = C.white,
        stroke: string = C.border,
      ) => {
        doc
          .roundedRect(x, y, width, height, radius)
          .fillAndStroke(fill, stroke);
      };

      const divider = (y: number) => {
        doc
          .moveTo(48, y)
          .lineTo(547, y)
          .lineWidth(0.7)
          .strokeColor(C.border)
          .stroke();
      };

      const sectionTitle = (
        number: string,
        title: string,
        subtitle?: string,
      ) => {
        const y = doc.y;

        doc.circle(58, y + 7, 10).fill(C.gold);

        drawText(number, 51, y + 1.5, {
          size: 7,
          color: theme.colors.onPrimary,
          font: 'Helvetica-Bold',
          width: 14,
          align: 'center',
        });

        drawText(title, 78, y - 2, {
          size: 16,
          color: C.navy,
          font: 'Helvetica-Bold',
        });

        if (subtitle) {
          drawText(subtitle, 78, y + 18, {
            size: 8.5,
            color: C.muted,
          });
        }

        doc.y = y + (subtitle ? 42 : 30);
      };

      const pageHeader = () => {
        drawText(businessName, 48, 28, {
          size: 8,
          color: C.muted,
          font: 'Helvetica-Bold',
        });

        drawText('BUSINESS REPORT', 430, 28, {
          size: 7,
          color: C.gold,
          font: 'Helvetica-Bold',
          width: 117,
          align: 'right',
        });

        divider(42);
      };

      const pageFooter = () => {
        const y = 770;

        divider(y);

        drawText(BRAND_MARK, 48, y + 8, {
          size: 7.5,
          color: C.muted,
          font: 'Helvetica-Bold',
          // outsideMargin: true,
        });

        drawText(
          theme.footerLine || 'Generated automatically from business records',
          160,
          y + 8,
          {
            size: 7,
            color: C.muted,
            width: 250,
            align: 'center',
            // outsideMargin: true,
          },
        );

        // Del - Page ?
        /* drawText(`${doc.bufferedPageRange().count}`, 520, y + 10, {
          size: 7.5,
          color: C.muted,
          width: 27,
          align: 'right',
        }); */
      };

      const addPage = () => {
        doc.addPage();
        pageHeader();
        pageFooter();
        doc.y = 66;
      };

      const stampPageNumbers = () => {
        const range = doc.bufferedPageRange();
        const total = range.start + range.count;

        for (let i = range.start + 1; i < total; i++) {
          doc.switchToPage(i);

          drawText(`${i + 1} / ${total}`, 495, 778, {
            size: 7.5,
            color: C.muted,
            width: 52,
            align: 'right',
            // outsideMargin: true,
          });
        }
      };

      const statCard = (
        x: number,
        y: number,
        width: number,
        label: string,
        value: string,
        color: string,
        soft: string,
        note?: string,
      ) => {
        doc.roundedRect(x, y, width, 82, 12).fill(soft);

        doc.rect(x, y, 4, 82).fill(color);

        drawText(label.toUpperCase(), x + 16, y + 14, {
          size: 7.5,
          color: C.muted,
          font: 'Helvetica-Bold',
          width: width - 28,
        });

        drawText(value, x + 16, y + 31, {
          size: 16,
          color: C.text,
          font: 'Helvetica-Bold',
          width: width - 28,
        });

        if (note) {
          drawText(note, x + 16, y + 58, {
            size: 7.5,
            color,
            width: width - 28,
          });
        }
      };

      const tableHeader = (
        columns: {
          label: string;
          x: number;
          width: number;
          align?: 'left' | 'center' | 'right';
        }[],
        y: number,
      ) => {
        doc.roundedRect(48, y, 499, 27, 6).fill(C.navy);

        for (const column of columns) {
          drawText(column.label, column.x, y + 9, {
            size: 7.5,
            color: C.white,
            font: 'Helvetica-Bold',
            width: column.width,
            align: column.align ?? 'left',
          });
        }
      };

      const tableRow = (
        columns: {
          text: string;
          x: number;
          width: number;
          align?: 'left' | 'center' | 'right';
          color?: string;
          bold?: boolean;
        }[],
        y: number,
        height = 27,
        alternate = false,
      ) => {
        doc.rect(48, y, 499, height).fill(alternate ? '#F8FAFC' : C.white);

        for (const column of columns) {
          drawText(column.text, column.x, y + 9, {
            size: 8,
            color: column.color ?? C.text,
            font: column.bold ? 'Helvetica-Bold' : 'Helvetica',
            width: column.width,
            align: column.align ?? 'left',
          });
        }

        doc
          .moveTo(48, y + height)
          .lineTo(547, y + height)
          .lineWidth(0.4)
          .strokeColor(C.border)
          .stroke();
      };

      const progressBar = (
        x: number,
        y: number,
        width: number,
        percentage: number,
        color: string,
      ) => {
        const pct = Math.max(0, Math.min(100, percentage));

        doc.roundedRect(x, y, width, 7, 3.5).fill(C.surface);

        if (pct > 0) {
          doc
            .roundedRect(x, y, Math.max(4, (width * pct) / 100), 7, 3.5)
            .fill(color);
        }
      };

      /*
       * ============================================================
       * COVER
       * ============================================================
       */

      doc.rect(0, 0, 595.28, 841.89).fill(C.navy);

      // Decorative geometry
      doc.circle(530, 75, 130).fill(C.navyLight);

      doc.circle(530, 75, 92).lineWidth(1).strokeColor('#1D3B5F').stroke();

      doc.circle(530, 75, 55).lineWidth(1).strokeColor('#315274').stroke();

      doc.rect(48, 70, 7, 115).fill(C.gold);

      drawText('BUSINESS', 78, 72, {
        size: 9,
        color: C.gold,
        font: 'Helvetica-Bold',
      });

      drawText('PERFORMANCE', 78, 92, {
        size: 30,
        color: C.white,
        font: 'Helvetica-Bold',
      });

      drawText('REPORT', 78, 126, {
        size: 30,
        color: C.white,
        font: 'Helvetica-Bold',
      });

      drawText(businessName, 78, 190, {
        size: 18,
        color: '#DDE7F2',
        font: 'Helvetica-Bold',
        width: 390,
      });

      drawText('Laporan kinerja bisnis & analisis operasional', 78, 218, {
        size: 10,
        color: '#9AAABD',
        width: 390,
      });

      // Period block
      doc.roundedRect(78, 285, 439, 92, 14).fill(C.navyLight);

      drawText('PERIODE LAPORAN', 98, 305, {
        size: 7,
        color: C.gold,
        font: 'Helvetica-Bold',
      });

      drawText(`${formatDate(startDate)}  —  ${formatDate(endDate)}`, 98, 325, {
        size: 15,
        color: C.white,
        font: 'Helvetica-Bold',
        width: 395,
      });

      drawText(BRAND_MARK, 98, 352, {
        size: 7.5,
        color: '#9AAABD',
      });

      // Cover financial highlight
      const coverNet = data.netProfit.netProfit;
      const coverRevenue = data.summary.revenue;

      drawText('NET PROFIT', 78, 470, {
        size: 8,
        color: '#9AAABD',
        font: 'Helvetica-Bold',
      });

      drawText(money(coverNet), 78, 490, {
        size: 28,
        color: coverNet >= 0 ? '#34D399' : '#F87171',
        font: 'Helvetica-Bold',
      });

      drawText(
        `${data.summary.totalOrders.toLocaleString('id-ID')} order · ${moneyShort(coverRevenue)} omzet`,
        78,
        530,
        {
          size: 9,
          color: '#CBD5E1',
        },
      );

      // Bottom metadata
      drawText('CONFIDENTIAL BUSINESS REPORT', 78, 750, {
        size: 7,
        color: '#64748B',
        font: 'Helvetica-Bold',
      });

      drawText(BRAND_MARK, 78, 770, {
        size: 9,
        color: C.white,
        font: 'Helvetica-Bold',
      });

      // Del - Ambigu Stat
      /* drawText('01', 500, 770, {
        size: 8,
        color: C.gold,
        font: 'Helvetica-Bold',
        width: 17,
        align: 'right',
      }); */

      /*
       * ============================================================
       * 01 — EXECUTIVE OVERVIEW
       * ============================================================
       */

      addPage();

      sectionTitle(
        '01',
        'Executive Overview',
        'Snapshot utama performa bisnis pada periode yang dipilih.',
      );

      const cardWidth = 239;

      statCard(
        48,
        125,
        cardWidth,
        'Omzet',
        money(data.summary.revenue),
        C.green,
        C.greenSoft,
        'Total penjualan terealisasi',
      );

      statCard(
        308,
        125,
        cardWidth,
        'Laba Kotor',
        money(data.summary.grossProfit),
        C.blue,
        C.blueSoft,
        'Omzet setelah COGS',
      );

      statCard(
        48,
        220,
        cardWidth,
        'Total Order',
        data.summary.totalOrders.toLocaleString('id-ID'),
        C.purple,
        C.purpleSoft,
        'Order yang tercatat',
      );

      statCard(
        308,
        220,
        cardWidth,
        'Laba Bersih',
        money(data.netProfit.netProfit),
        data.netProfit.netProfit >= 0 ? C.gold : C.danger,
        data.netProfit.netProfit >= 0 ? C.goldSoft : C.dangerSoft,
        'Setelah beban operasional',
      );

      // Financial bridge
      doc.y = 335;

      roundedRect(48, doc.y, 499, 192, 12);

      drawText('FINANCIAL BRIDGE', 68, doc.y + 20, {
        size: 8,
        color: C.muted,
        font: 'Helvetica-Bold',
      });

      const bridgeY = doc.y + 58;

      const bridgeItems = [
        {
          label: 'Omzet',
          value: data.netProfit.revenue,
          color: C.green,
        },
        {
          label: 'COGS',
          value: data.netProfit.cogs === 0 ? 0 : -data.netProfit.cogs,
          color: C.danger,
        },
        {
          label: 'Laba Kotor',
          value: data.netProfit.grossProfit,
          color: C.blue,
        },
        {
          label: 'Operasional',
          value: -data.netProfit.operatingExpense,
          color: C.orange,
        },
        {
          label: 'Penyusutan',
          value: -data.netProfit.depreciationExpense,
          color: C.orange,
        },
        {
          label: 'Laba Bersih',
          value: data.netProfit.netProfit,
          color: data.netProfit.netProfit >= 0 ? C.gold : C.danger,
        },
      ];

      // const bridgeWidth = 82;
      const bridgeWidth = 66;
      const bridgeSpacing = 77;

      bridgeItems.forEach((item, index) => {
        const x = 68 + index * bridgeSpacing;

        doc
          .roundedRect(x, bridgeY, bridgeWidth, 76, 9)
          .fill(index === bridgeItems.length - 1 ? C.goldSoft : C.surface);

        doc.rect(x, bridgeY, bridgeWidth, 4).fill(item.color);

        drawText(item.label, x + 8, bridgeY + 16, {
          size: 7,
          color: C.muted,
          font: 'Helvetica-Bold',
          width: bridgeWidth - 16,
        });

        drawText(
          item.value < 0
            ? `-${money(Math.abs(item.value))}`
            : money(item.value),
          x + 8,
          bridgeY + 35,
          {
            size: 9,
            color: item.color,
            font: 'Helvetica-Bold',
            width: bridgeWidth - 16,
          },
        );
      });

      drawText(
        'Laba bersih dihitung sebagai laba kotor dikurangi beban operasional (transaksi OUT non-CAPEX) dan beban penyusutan aset.',
        68,
        bridgeY + 94,
        {
          size: 7.5,
          color: C.muted,
          width: 450,
        },
      );

      /*
       * ============================================================
       * 02 — FINANCIAL PERFORMANCE
       * ============================================================
       */

      addPage();

      sectionTitle(
        '02',
        'Financial Performance',
        'Rincian struktur pendapatan, biaya, dan profitabilitas.',
      );

      const financialRows = [
        ['Omzet Penjualan', data.netProfit.revenue, C.text],
        [
          'Modal / COGS',
          data.netProfit.cogs === 0 ? 0 : -data.netProfit.cogs,
          C.danger,
        ],
        ['Laba Kotor', data.netProfit.grossProfit, C.blue],
        ['Beban Operasional', -data.netProfit.operatingExpense, C.orange],
        ['Beban Penyusutan', -data.netProfit.depreciationExpense, C.orange],
        [
          'Laba Bersih',
          data.netProfit.netProfit,
          data.netProfit.netProfit >= 0 ? C.green : C.danger,
        ],
      ];

      let fy = 122;

      financialRows.forEach(([label, value, color], index) => {
        const amount = Number(value);

        if (index === 2 || index === 5) {
          doc
            .roundedRect(48, fy - 5, 499, 48, 8)
            .fill(index === 5 ? C.goldSoft : C.blueSoft);
        }

        drawText(String(label), 68, fy + 9, {
          size: index === 5 ? 10 : 9,
          color: index === 5 ? C.navy : C.subtle,
          font: index === 2 || index === 5 ? 'Helvetica-Bold' : 'Helvetica',
          width: 280,
        });

        drawText(
          amount < 0 ? `-${money(Math.abs(amount))}` : money(amount),
          350,
          fy + 9,
          {
            size: index === 5 ? 11 : 9,
            color: String(color),
            font: 'Helvetica-Bold',
            width: 175,
            align: 'right',
          },
        );

        fy += index === 2 || index === 5 ? 62 : 42;
      });

      // Margin cards
      const grossMargin =
        data.netProfit.revenue === 0
          ? 0
          : (data.netProfit.grossProfit / data.netProfit.revenue) * 100;

      const netMargin =
        data.netProfit.revenue === 0
          ? 0
          : (data.netProfit.netProfit / data.netProfit.revenue) * 100;

      statCard(
        48,
        fy + 12,
        239,
        'Gross Margin',
        `${grossMargin.toFixed(1)}%`,
        C.blue,
        C.blueSoft,
        'Laba kotor / omzet',
      );

      statCard(
        308,
        fy + 12,
        239,
        'Net Margin',
        `${netMargin.toFixed(1)}%`,
        data.netProfit.netProfit >= 0 ? C.green : C.danger,
        data.netProfit.netProfit >= 0 ? C.greenSoft : C.dangerSoft,
        'Laba bersih / omzet',
      );

      /*
       * ============================================================
       * 03 — SALES PERFORMANCE
       * ============================================================
       */

      addPage();

      sectionTitle(
        '03',
        'Sales Performance',
        'Performa penjualan berdasarkan hari dan produk/layanan.',
      );

      // Trend
      roundedRect(48, 120, 499, 220, 12);

      drawText('TREND OMZET HARIAN', 68, 140, {
        size: 8,
        color: C.muted,
        font: 'Helvetica-Bold',
      });

      const trend = data.trend;
      const maxRevenue = Math.max(1, ...trend.map((item) => item.revenue));

      if (trend.length === 0) {
        drawText('Belum ada data penjualan pada periode ini.', 68, 180, {
          size: 9,
          color: C.muted,
        });
      } else {
        const chartX = 68;
        const chartY = 175;
        const chartWidth = 455;
        const chartHeight = 125;

        doc
          .moveTo(chartX, chartY)
          .lineTo(chartX, chartY + chartHeight)
          .lineTo(chartX + chartWidth, chartY + chartHeight)
          .lineWidth(0.6)
          .strokeColor(C.border)
          .stroke();

        const visibleTrend =
          trend.length > 15
            ? trend.filter(
                (_, index) => index % Math.ceil(trend.length / 15) === 0,
              )
            : trend;

        const barGap = 5;

        const barWidth = Math.max(
          5,
          (chartWidth - barGap * visibleTrend.length) /
            Math.max(1, visibleTrend.length),
        );

        visibleTrend.forEach((item, index) => {
          const height =
            item.revenue === 0
              ? 2
              : Math.max(3, (item.revenue / maxRevenue) * chartHeight);

          const x = chartX + index * (barWidth + barGap);

          const y = chartY + chartHeight - height;

          doc.roundedRect(x, y, barWidth, height, 2).fill(C.green);

          if (
            index === 0 ||
            index === visibleTrend.length - 1 ||
            index % 3 === 0
          ) {
            drawText(
              formatShortDate(item.date),
              x - 8,
              chartY + chartHeight + 8,
              {
                size: 6.5,
                color: C.muted,
                width: barWidth + 16,
                align: 'center',
              },
            );
          }
        });
      }

      // Chart kedua — jumlah order, terpisah dari omzet (beda skala, jangan digabung)
      doc.y = 355;

      drawText('JUMLAH ORDER HARIAN', 48, doc.y, {
        size: 8,
        color: C.muted,
        font: 'Helvetica-Bold',
      });

      roundedRect(48, doc.y + 18, 499, 130, 12);

      if (trend.length === 0) {
        drawText('Belum ada data order.', 68, doc.y + 65, {
          size: 9,
          color: C.muted,
        });
      } else {
        const ocChartX = 68;
        const ocChartY = doc.y + 32;
        const ocChartWidth = 455;
        const ocChartHeight = 70;

        const maxOrders = Math.max(1, ...trend.map((t) => t.orderCount));

        const visibleOrders =
          trend.length > 15
            ? trend.filter((_, i) => i % Math.ceil(trend.length / 15) === 0)
            : trend;

        const ocBarGap = 5;
        const ocBarWidth = Math.max(
          5,
          (ocChartWidth - ocBarGap * visibleOrders.length) /
            Math.max(1, visibleOrders.length),
        );

        visibleOrders.forEach((item, index) => {
          const height =
            item.orderCount === 0
              ? 2
              : Math.max(3, (item.orderCount / maxOrders) * ocChartHeight);
          const x = ocChartX + index * (ocBarWidth + ocBarGap);
          const y = ocChartY + ocChartHeight - height;

          doc.roundedRect(x, y, ocBarWidth, height, 2).fill(C.purple);

          if (item.orderCount > 0 && ocBarWidth > 12) {
            drawText(String(item.orderCount), x - 4, y - 11, {
              size: 6.5,
              color: C.purple,
              font: 'Helvetica-Bold',
              width: ocBarWidth + 8,
              align: 'center',
            });
          }

          if (
            index === 0 ||
            index === visibleOrders.length - 1 ||
            index % 3 === 0
          ) {
            drawText(
              formatShortDate(item.date),
              x - 8,
              ocChartY + ocChartHeight + 8,
              {
                size: 6.5,
                color: C.muted,
                width: ocBarWidth + 16,
                align: 'center',
              },
            );
          }
        });
      }

      // Top items
      addPage();

      sectionTitle(
        '03',
        'Sales Performance',
        'Lanjutan — item/layanan terlaris pada periode ini.',
      );

      drawText('ITEM TERLARIS', 48, doc.y, {
        size: 8,
        color: C.muted,
        font: 'Helvetica-Bold',
      });

      let itemY = doc.y + 22;

      if (data.topItems.length === 0) {
        drawText('Belum ada data item.', 48, itemY, {
          size: 9,
          color: C.muted,
        });
      } else {
        data.topItems.slice(0, 10).forEach((item, index) => {
          const maxSold = Math.max(1, ...data.topItems.map((x) => x.totalSold));

          const rank = index + 1;

          drawText(String(rank).padStart(2, '0'), 48, itemY + 4, {
            size: 8,
            color: rank <= 3 ? C.gold : C.muted,
            font: 'Helvetica-Bold',
            width: 24,
          });

          drawText(truncate(item.itemName, 30), 82, itemY + 4, {
            size: 8.5,
            color: C.text,
            font: rank <= 3 ? 'Helvetica-Bold' : 'Helvetica',
            width: 155,
          });

          progressBar(
            245,
            itemY + 5,
            210,
            (item.totalSold / maxSold) * 100,
            rank === 1 ? C.gold : C.blue,
          );

          drawText(
            `${item.totalSold}${item.unit ? ' ' + item.unit : 'x'}`,
            470,
            itemY + 4,
            {
              size: 8,
              color: C.text,
              font: 'Helvetica-Bold',
              width: 45,
              align: 'right',
            },
          );

          itemY += 25;
        });
      }

      /*
       * ============================================================
       * 04 — PAYMENT & PROMO
       * ============================================================
       */

      addPage();

      sectionTitle(
        '04',
        'Payment & Promotion',
        'Analisis metode pembayaran dan penggunaan promo.',
      );

      roundedRect(48, 120, 242, 285, 12);

      drawText('METODE PEMBAYARAN', 68, 142, {
        size: 8,
        color: C.muted,
        font: 'Helvetica-Bold',
      });

      if (data.payments.length === 0) {
        drawText('Belum ada data pembayaran.', 68, 180, {
          size: 8.5,
          color: C.muted,
        });
      } else {
        let py = 175;

        data.payments.forEach((payment) => {
          const pct = parseFloat(payment.percentage) || 0;

          drawText(truncate(payment.method, 22), 68, py, {
            size: 8.5,
            color: C.text,
            font: 'Helvetica-Bold',
            width: 125,
          });

          drawText(`${payment.percentage}`, 210, py, {
            size: 8,
            color: C.blue,
            font: 'Helvetica-Bold',
            width: 58,
            align: 'right',
          });

          drawText(`${payment.count}x`, 68, py + 14, {
            size: 7,
            color: C.muted,
          });

          progressBar(68, py + 31, 182, pct, C.blue);

          py += 62;
        });
      }

      roundedRect(305, 120, 242, 285, 12);

      drawText('PROMO & DISKON', 325, 142, {
        size: 8,
        color: C.muted,
        font: 'Helvetica-Bold',
      });

      const promoItems = [
        ['Total Diskon', money(data.promo.totalDiscount)],
        ['Order dengan Promo', `${data.promo.ordersWithPromo} order`],
        ['Porsi terhadap Omzet', data.promo.discountPercentage],
      ];

      let promoY = 178;

      promoItems.forEach(([label, value], index) => {
        drawText(label, 325, promoY, {
          size: 8,
          color: C.muted,
          width: 125,
        });

        drawText(value, 325, promoY + 17, {
          size: index === 0 ? 15 : 12,
          color: C.orange,
          font: 'Helvetica-Bold',
          width: 195,
        });

        if (index < promoItems.length - 1) {
          doc
            .moveTo(325, promoY + 50)
            .lineTo(527, promoY + 50)
            .lineWidth(0.5)
            .strokeColor(C.border)
            .stroke();
        }

        promoY += 75;
      });

      /*
       * ============================================================
       * 05 — EXPENSE ANALYSIS
       * ============================================================
       */

      addPage();

      sectionTitle(
        '05',
        'Expense Analysis',
        'Distribusi pengeluaran berdasarkan kategori transaksi.',
      );

      let ey = 125;

      if (data.expenseByCategory.length === 0) {
        roundedRect(48, ey, 499, 100, 12);

        drawText(
          'Belum ada catatan pengeluaran pada periode ini.',
          68,
          ey + 40,
          {
            size: 9,
            color: C.muted,
            width: 460,
            align: 'center',
          },
        );
        ey += 110;
      } else {
        const maxExpense = Math.max(
          1,
          ...data.expenseByCategory.map((x) => x.total),
        );

        data.expenseByCategory.forEach((expense, index) => {
          if (ey > 690) {
            addPage();
            sectionTitle(
              '05',
              'Expense Analysis',
              'Lanjutan distribusi pengeluaran berdasarkan kategori transaksi.',
            );
            ey = 125;
          }

          const percentage = (expense.total / maxExpense) * 100;

          const label =
            expense.category === 'EXPENSE'
              ? 'Operasional'
              : expense.category === 'CAPEX'
                ? 'Aset / Modal'
                : expense.category === 'ADJUSTMENT'
                  ? 'Penyesuaian'
                  : expense.category === 'FUND_OUT'
                    ? 'Modal Keluar'
                    : expense.category === 'OTHER'
                      ? 'Lainnya'
                      : expense.category;

          roundedRect(
            48,
            ey,
            499,
            74,
            10,
            index % 2 === 0 ? C.white : '#F8FAFC',
          );

          drawText(label, 68, ey + 14, {
            size: 9,
            color: C.text,
            font: 'Helvetica-Bold',
            width: 170,
          });

          drawText(money(expense.total), 370, ey + 14, {
            size: 9,
            color: C.pink,
            font: 'Helvetica-Bold',
            width: 157,
            align: 'right',
          });

          drawText(`${expense.count} transaksi`, 68, ey + 38, {
            size: 7.5,
            color: C.muted,
          });

          progressBar(175, ey + 42, 180, percentage, C.pink);

          drawText(`${percentage.toFixed(1)}%`, 365, ey + 38, {
            size: 7.5,
            color: C.muted,
            width: 45,
            align: 'right',
          });

          ey += 86;
        });
      }

      // - TOP PENGELUARAN INDIVIDUAL ---
      if (data.topExpenses.length > 0) {
        if (ey > 550) {
          addPage();
          sectionTitle(
            '05',
            'Expense Analysis',
            'Lanjutan — pengeluaran individual terbesar.',
          );
          ey = 125;
        } else {
          ey += 20;
        }

        drawText('TOP PENGELUARAN INDIVIDUAL', 48, ey, {
          size: 8,
          color: C.muted,
          font: 'Helvetica-Bold',
        });
        ey += 22;

        const maxExpenseAmount = Math.max(
          1,
          ...data.topExpenses.map((e) => e.amount),
        );

        data.topExpenses.forEach((tx, index) => {
          const rank = index + 1;

          drawText(String(rank).padStart(2, '0'), 48, ey + 4, {
            size: 8,
            color: rank <= 3 ? C.gold : C.muted,
            font: 'Helvetica-Bold',
            width: 24,
          });
          drawText(
            truncate(tx.description || tx.txNumber || '-', 28),
            82,
            ey + 4,
            {
              size: 8.5,
              color: C.text,
              font: rank <= 3 ? 'Helvetica-Bold' : 'Helvetica',
              width: 175,
            },
          );
          progressBar(
            265,
            ey + 5,
            190,
            (tx.amount / maxExpenseAmount) * 100,
            C.pink,
          );
          drawText(money(tx.amount), 462, ey + 4, {
            size: 8,
            color: C.pink,
            font: 'Helvetica-Bold',
            width: 53,
            align: 'right',
          });

          ey += 25;
        });

        drawText(
          'Untuk rincian lengkap seluruh transaksi pada periode ini, unduh laporan dalam format Excel.',
          48,
          ey + 10,
          { size: 7.5, color: C.muted, width: 460 },
        );
      }

      /*
       * ============================================================
       * 06 — DAILY DETAIL
       * ============================================================
       */

      addPage();

      sectionTitle(
        '06',
        'Daily Sales Detail',
        'Rincian omzet dan laba berdasarkan tanggal.',
      );

      if (data.trend.length === 0) {
        drawText('Belum ada data tren harian.', 48, 125, {
          size: 9,
          color: C.muted,
        });
      } else {
        const columns = [
          {
            label: 'Tanggal',
            x: 62,
            width: 90,
          },
          {
            label: 'Omzet',
            x: 180,
            width: 125,
            align: 'right' as const,
          },
          {
            label: 'Laba',
            x: 335,
            width: 115,
            align: 'right' as const,
          },
          {
            label: 'Margin',
            x: 470,
            width: 55,
            align: 'right' as const,
          },
        ];

        tableHeader(columns, 120);

        let rowY = 147;

        data.trend.forEach((item, index) => {
          if (rowY > 735) {
            addPage();

            sectionTitle(
              '06',
              'Daily Sales Detail',
              'Lanjutan rincian omzet dan laba berdasarkan tanggal.',
            );

            tableHeader(columns, 120);
            rowY = 147;
          }

          const margin =
            item.revenue === 0 ? 0 : (item.profit / item.revenue) * 100;

          tableRow(
            [
              {
                text: formatDate(item.date),
                x: 62,
                width: 90,
              },
              {
                text: money(item.revenue),
                x: 180,
                width: 125,
                align: 'right',
                bold: true,
              },
              {
                text: money(item.profit),
                x: 335,
                width: 115,
                align: 'right',
                color: item.profit >= 0 ? C.green : C.danger,
                bold: true,
              },
              {
                text: `${margin.toFixed(1)}%`,
                x: 470,
                width: 55,
                align: 'right',
              },
            ],
            rowY,
            28,
            index % 2 === 1,
          );

          rowY += 28;
        });
      }

      /*
       * ============================================================
       * 07 — REPORT NOTES
       * ============================================================
       */

      addPage();

      sectionTitle(
        '07',
        'Report Notes',
        'Catatan metodologi dan cakupan data laporan.',
      );

      const notes = [
        [
          'Revenue',
          'Omzet menggunakan finalAmount dari order yang tidak dibatalkan dan berstatus pembayaran PAID.',
        ],
        ['COGS', 'Modal menggunakan totalCogs yang tercatat pada order.'],
        ['Gross Profit', 'Laba kotor dihitung dari omzet dikurangi COGS.'],
        [
          'Operating Expense',
          'Beban operasional menggunakan transaksi bertipe OUT yang tercatat pada periode laporan.',
        ],
        [
          'Net Profit',
          'Laba bersih dihitung dari laba kotor dikurangi beban operasional (di luar transaksi CAPEX) dan beban penyusutan aset tetap.',
        ],
        [
          'Depreciation',
          'Beban penyusutan dihitung garis lurus (straight-line), diprorata harian sesuai overlap aset dengan periode laporan.',
        ],
        [
          'Payment Methods',
          'Distribusi metode pembayaran berdasarkan transaksi yang tercatat pada periode laporan.',
        ],
        [
          'Promo',
          'Nilai promo berasal dari discountAmount dan order yang memiliki promoId.',
        ],
      ];

      let ny = 125;

      notes.forEach(([title, description], index) => {
        roundedRect(48, ny, 499, 60, 9, index % 2 === 0 ? C.white : '#F8FAFC');

        drawText(title, 68, ny + 13, {
          size: 8,
          color: C.gold,
          font: 'Helvetica-Bold',
          width: 125,
        });

        drawText(description, 195, ny + 11, {
          size: 7.8,
          color: C.subtle,
          width: 325,
        });

        ny += 70;
      });

      // Closing statement
      roundedRect(48, ny + 12, 499, 105, 12, C.navy, C.navy);

      drawText('END OF REPORT', 68, ny + 34, {
        size: 8,
        color: C.gold,
        font: 'Helvetica-Bold',
      });

      drawText(
        'Laporan ini dibuat secara otomatis berdasarkan data yang tersedia di CoTE System.',
        68,
        ny + 55,
        {
          size: 11,
          color: C.white,
          font: 'Helvetica-Bold',
          width: 430,
        },
      );

      drawText(
        `${formatDate(startDate)} — ${formatDate(endDate)}`,
        68,
        ny + 82,
        {
          size: 8,
          color: '#9AAABD',
        },
      );

      stampPageNumbers();

      doc.end();
    });
  }
}
