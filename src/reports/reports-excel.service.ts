// cotebek/src/reports/reports-excel.service.ts
import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { OrdersReportsService } from './orders-reports.service';
import { TransactionsReportsService } from './transactions-reports.service';
import { NetProfitService } from './net-profit.service';
import {
  BRAND_MARK,
  SEMANTIC,
  toArgb,
  type ReportTheme,
} from '../common/utils/report-theme.util';
import { formatWibDateTime } from 'src/common/utils/timezone.util';

/* const COLORS = {
  navy: 'FF18324D',
  gold: 'FFD88900',
  blue: 'FF2563EB',
  green: 'FF059669',
  red: 'FFDC2626',
  purple: 'FF7C3AED',
  orange: 'FFEA580C',
  pink: 'FFDB2777',
  text: 'FF0F172A',
  muted: 'FF64748B',
  surface: 'FFF1F5F9',
  border: 'FFD7E0E9',
  white: 'FFFFFFFF',
}; */
const argb = (hex: string) => (hex.length === 6 ? `FF${hex}` : hex);

@Injectable()
export class ReportsExcelService {
  private COLORS!: Record<string, string>;

  constructor(
    private readonly ordersReportsService: OrdersReportsService,
    private readonly transactionsReportsService: TransactionsReportsService,
    private readonly netProfitService: NetProfitService,
  ) {}

  async generate(
    appId: string,
    // businessName: string,
    theme: ReportTheme,
    startDate: string,
    endDate: string,
    compareStartDate?: string,
    compareEndDate?: string,
  ): Promise<Buffer> {
    const hasCompare = !!(compareStartDate && compareEndDate);

    const businessName = theme.businessName;

    this.COLORS = {
      navy: toArgb(theme.colors.primaryDark),
      gold: toArgb(theme.colors.primary),
      blue: toArgb(SEMANTIC.blue),
      green: toArgb(SEMANTIC.green),
      red: toArgb(SEMANTIC.danger),
      purple: toArgb(SEMANTIC.purple),
      orange: toArgb(SEMANTIC.orange),
      pink: toArgb(SEMANTIC.pink),
      text: toArgb(SEMANTIC.text),
      muted: toArgb(SEMANTIC.muted),
      surface: toArgb(SEMANTIC.surface),
      border: toArgb(SEMANTIC.border),
      white: toArgb(SEMANTIC.white),
    };

    const [
      summaryRes,
      topItemsRes,
      trendRes,
      paymentRes,
      promoRes,
      netProfitRes,
      expenseCategoryRes,
      transactionDetailRes,
      assetsRes,
    ] = await Promise.all([
      this.ordersReportsService.getSummary(appId, startDate, endDate),
      this.ordersReportsService.getTopItems(appId, startDate, endDate),
      this.ordersReportsService.getSalesTrend(appId, startDate, endDate),
      this.ordersReportsService.getPaymentMethods(appId, startDate, endDate),
      this.ordersReportsService.getPromoBudget(appId, startDate, endDate),
      this.netProfitService.getNetProfit(appId, startDate, endDate),
      this.transactionsReportsService.getExpenseByCategory(
        appId,
        startDate,
        endDate,
      ),
      this.transactionsReportsService.getTransactionDetail(
        appId,
        startDate,
        endDate,
      ),
      this.netProfitService.getDepreciationBreakdown(appId, startDate, endDate),
    ]);

    let compareSummary: any = null;
    let comparePromo: any = null;
    let compareNetProfit: any = null;

    if (hasCompare) {
      [compareSummary, comparePromo, compareNetProfit] = await Promise.all([
        this.ordersReportsService.getSummary(
          appId,
          compareStartDate,
          compareEndDate,
        ),
        this.ordersReportsService.getPromoBudget(
          appId,
          compareStartDate,
          compareEndDate,
        ),
        this.netProfitService.getNetProfit(
          appId,
          compareStartDate,
          compareEndDate,
        ),
      ]);

      compareSummary = compareSummary.data;
      comparePromo = comparePromo.data;
      compareNetProfit = compareNetProfit.data;
    }

    const summary = summaryRes.data;
    const topItems = topItemsRes.data;
    const trend = trendRes.data;
    const payments = paymentRes.data;
    const promo = promoRes.data;
    const netProfit = netProfitRes.data;
    const expenses = expenseCategoryRes.data;
    const transactionDetail = transactionDetailRes.data;
    const assets = assetsRes.data; // getDepreciationBreakdown return array langsung, bukan {message, data}

    const workbook = new ExcelJS.Workbook();

    workbook.creator = 'CoTE';
    workbook.lastModifiedBy = 'CoTE';
    workbook.created = new Date();
    workbook.modified = new Date();
    workbook.properties.date1904 = false;

    workbook.title = `Laporan Bisnis — ${businessName}`;
    workbook.subject = 'Business Performance Report';
    workbook.keywords = 'CoTE, laporan, bisnis';
    workbook.category = 'Report';

    this.buildOverviewSheet(
      workbook,
      businessName,
      startDate,
      endDate,
      summary,
      netProfit,
      promo,
      hasCompare ? compareSummary : null,
      hasCompare ? compareNetProfit : null,
      hasCompare ? comparePromo : null,
    );

    this.buildSalesSheet(workbook, trend);
    this.buildProductsSheet(workbook, topItems);
    this.buildPaymentsSheet(workbook, payments);
    this.buildExpensesSheet(workbook, expenses);
    this.buildTransactionDetailSheet(workbook, transactionDetail);
    this.buildAssetsSheet(workbook, assets);

    const buffer = await workbook.xlsx.writeBuffer();

    return Buffer.from(buffer);
  }

  private buildOverviewSheet(
    workbook: ExcelJS.Workbook,
    businessName: string,
    startDate: string,
    endDate: string,
    summary: any,
    netProfit: any,
    promo: any,
    compareSummary: any,
    compareNetProfit: any,
    comparePromo: any,
  ) {
    const ws = workbook.addWorksheet('01 Overview');

    ws.views = [{ showGridLines: false }];
    ws.pageSetup = {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    };

    ws.columns = [
      { width: 4 },
      { width: 24 },
      { width: 18 },
      { width: 4 },
      { width: 24 },
      { width: 18 },
      { width: 4 },
      { width: 24 },
      { width: 18 },
    ];

    ws.mergeCells('B2:I2');
    ws.getCell('B2').value = 'BUSINESS REPORT';
    ws.getCell('B2').font = {
      name: 'Aptos Display',
      size: 22,
      bold: true,
      color: { argb: this.COLORS.navy },
    };

    ws.mergeCells('B3:I3');
    ws.getCell('B3').value = businessName || 'Business Report';
    ws.getCell('B3').font = {
      name: 'Aptos',
      size: 12,
      bold: true,
      color: { argb: this.COLORS.gold },
    };

    ws.mergeCells('B4:I4');
    ws.getCell('B4').value =
      `${this.formatDate(startDate)} — ${this.formatDate(endDate)}`;

    ws.getCell('B4').font = {
      name: 'Aptos',
      size: 10,
      color: { argb: this.COLORS.muted },
    };

    ws.mergeCells('B5:I5');
    ws.getCell('B5').value = `Generated ${this.formatDateTime(new Date())}`;

    ws.getCell('B5').font = {
      name: 'Aptos',
      size: 9,
      color: { argb: this.COLORS.muted },
      italic: true,
    };

    this.addSectionTitle(ws, 'B7:I7', 'PERFORMANCE OVERVIEW');

    this.addKpiCard(
      ws,
      'B9:C12',
      'REVENUE',
      summary.revenue,
      this.COLORS.blue,
      'currency',
    );

    this.addKpiCard(
      ws,
      'D9:E12',
      'GROSS PROFIT',
      summary.grossProfit,
      this.COLORS.green,
      'currency',
    );

    this.addKpiCard(
      ws,
      'F9:G12',
      'NET PROFIT',
      netProfit.netProfit,
      netProfit.netProfit >= 0 ? this.COLORS.green : this.COLORS.red,
      'currency',
    );

    this.addKpiCard(
      ws,
      'H9:I12',
      'TOTAL ORDERS',
      summary.totalOrders,
      this.COLORS.gold,
      'number',
    );

    this.addSectionTitle(ws, 'B14:E14', 'PROFIT & LOSS');

    const pnl = [
      ['Revenue', netProfit.revenue, this.COLORS.text],
      ['COGS', -netProfit.cogs, this.COLORS.red],
      ['Gross Profit', netProfit.grossProfit, this.COLORS.green],
      ['Operating Expenses', -netProfit.operatingExpense, this.COLORS.red],
      ['Depreciation', -netProfit.depreciationExpense, this.COLORS.orange],
      [
        'Net Profit',
        netProfit.netProfit,
        netProfit.netProfit >= 0 ? this.COLORS.green : this.COLORS.red,
      ],
    ];

    pnl.forEach(([label, value, color], index) => {
      const row = 15 + index;
      ws.mergeCells(`B${row}:C${row}`);

      ws.getCell(`B${row}`).value = label;
      ws.getCell(`D${row}`).value = value;

      ws.getCell(`B${row}`).font = {
        name: 'Aptos',
        size: label === 'Net Profit' ? 11 : 10,
        bold: label === 'Gross Profit' || label === 'Net Profit',
        color: { argb: this.COLORS.text },
      };

      ws.getCell(`D${row}`).font = {
        name: 'Aptos',
        size: label === 'Net Profit' ? 12 : 10,
        bold: label === 'Gross Profit' || label === 'Net Profit',
        color: { argb: color as string },
      };

      ws.getCell(`D${row}`).numFmt = '"Rp" #,##0;[Red]-"Rp" #,##0;—';

      if (label === 'Gross Profit' || label === 'Net Profit') {
        for (let col = 2; col <= 4; col++) {
          ws.getCell(row, col).border = {
            top: {
              style: label === 'Net Profit' ? 'medium' : 'thin',
              color: { argb: this.COLORS.border },
            },
          };
        }
      }
    });

    this.addSectionTitle(ws, 'F14:I14', 'PROMO & DISCOUNT');

    const promoRows = [
      ['Total Discount', promo.totalDiscount, 'currency'],
      ['Promo Orders', promo.ordersWithPromo, 'number'],
      ['Discount Rate', promo.discountPercentage, 'percentage'],
    ];

    promoRows.forEach(([label, value, type], index) => {
      const row = 15 + index;

      ws.mergeCells(`F${row}:H${row}`);

      ws.getCell(`F${row}`).value = label;
      ws.getCell(`I${row}`).value = value;

      ws.getCell(`F${row}`).font = {
        name: 'Aptos',
        size: 10,
        color: { argb: this.COLORS.muted },
      };

      ws.getCell(`I${row}`).font = {
        name: 'Aptos',
        size: 10,
        bold: true,
        color: { argb: this.COLORS.orange },
      };

      if (type === 'currency') {
        ws.getCell(`I${row}`).numFmt = '"Rp" #,##0;[Red]-"Rp" #,##0;—';
      }

      if (type === 'percentage') {
        ws.getCell(`I${row}`).value = this.parsePercentage(
          promo.discountPercentage,
        );
        ws.getCell(`I${row}`).numFmt = '0.0%';
      }
    });

    if (compareSummary && compareNetProfit) {
      this.addSectionTitle(ws, 'B22:I22', 'PERIOD COMPARISON');

      const comparisons = [
        ['Revenue', summary.revenue, compareSummary.revenue],
        ['Gross Profit', summary.grossProfit, compareSummary.grossProfit],
        ['Net Profit', netProfit.netProfit, compareNetProfit.netProfit],
        ['Orders', summary.totalOrders, compareSummary.totalOrders],
      ];

      ws.getCell('B23').value = 'Metric';
      ws.getCell('C23').value = 'Current';
      ws.getCell('D23').value = 'Previous';
      ws.getCell('E23').value = 'Change';

      ['B23', 'C23', 'D23', 'E23'].forEach((cell) => {
        ws.getCell(cell).font = {
          bold: true,
          size: 9,
          color: { argb: this.COLORS.white },
        };
        ws.getCell(cell).fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: this.COLORS.navy },
        };
      });

      comparisons.forEach(([label, current, previous], index) => {
        const row = 24 + index;
        const change =
          previous === 0 ? null : ((current - previous) / previous) * 100;

        ws.getCell(`B${row}`).value = label;
        ws.getCell(`C${row}`).value = current;
        ws.getCell(`D${row}`).value = previous;
        ws.getCell(`E${row}`).value = change === null ? '—' : change / 100;

        ws.getCell(`C${row}`).numFmt =
          label === 'Orders' ? '#,##0' : '"Rp" #,##0;[Red]-"Rp" #,##0;—';

        ws.getCell(`D${row}`).numFmt =
          label === 'Orders' ? '#,##0' : '"Rp" #,##0;[Red]-"Rp" #,##0;—';

        if (change !== null) {
          ws.getCell(`E${row}`).numFmt = '0.0%;[Red]-0.0%';

          ws.getCell(`E${row}`).font = {
            bold: true,
            color: {
              argb: change >= 0 ? this.COLORS.green : this.COLORS.red,
            },
          };
        }
      });

      if (comparePromo) {
        ws.mergeCells('F23:I23');
        ws.getCell('F23').value = 'PROMO — PREVIOUS PERIOD';
        ws.getCell('F23').font = {
          bold: true,
          size: 9,
          color: { argb: this.COLORS.white },
        };
        ws.getCell('F23').fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: this.COLORS.orange },
        };

        ws.mergeCells('F24:H24');
        ws.getCell('F24').value = 'Total Discount';
        ws.getCell('I24').value = comparePromo.totalDiscount;
        ws.getCell('I24').numFmt = '"Rp" #,##0';

        ws.mergeCells('F25:H25');
        ws.getCell('F25').value = 'Promo Orders';
        ws.getCell('I25').value = comparePromo.ordersWithPromo;

        ws.mergeCells('F26:H26');
        ws.getCell('F26').value = 'Discount Rate';
        ws.getCell('I26').value = comparePromo.discountPercentage;
      }
    }

    ws.mergeCells('B30:I30');
    ws.getCell('B30').value = BRAND_MARK;
    ws.getCell('B30').alignment = { horizontal: 'right' };
    ws.getCell('B30').font = {
      size: 8,
      color: { argb: this.COLORS.muted },
      italic: true,
    };
  }

  private buildSalesSheet(workbook: ExcelJS.Workbook, trend: any[]) {
    const ws = workbook.addWorksheet('02 Sales');

    ws.views = [{ showGridLines: false, state: 'frozen', ySplit: 9 }];

    ws.columns = [
      { width: 16 },
      { width: 20 },
      { width: 20 },
      { width: 20 },
      { width: 18 },
    ];

    this.addSheetHeader(
      ws,
      'SALES PERFORMANCE',
      'Daily revenue & gross profit',
    );

    const headerRow = 9;

    ['Date', 'Revenue', 'COGS', 'Gross Profit', 'Margin'].forEach(
      (value, index) => {
        const cell = ws.getCell(headerRow, index + 1);
        cell.value = value;
        this.styleTableHeader(cell);
      },
    );

    trend.forEach((item, index) => {
      const row = headerRow + 1 + index;
      const revenue = Number(item.revenue || 0);
      const profit = Number(item.profit || 0);
      const cogs = revenue - profit;
      const margin = revenue === 0 ? 0 : profit / revenue;

      ws.getCell(row, 1).value = item.date;
      ws.getCell(row, 1).numFmt = '@';
      ws.getCell(row, 1).alignment = { horizontal: 'left' };

      ws.getCell(row, 2).value = revenue;
      ws.getCell(row, 3).value = cogs;
      ws.getCell(row, 4).value = profit;
      ws.getCell(row, 5).value = margin;

      ws.getCell(row, 2).numFmt = '"Rp" #,##0';
      ws.getCell(row, 3).numFmt = '"Rp" #,##0';
      ws.getCell(row, 4).numFmt = '"Rp" #,##0';
      ws.getCell(row, 5).numFmt = '0.0%';

      this.styleTableRow(ws, row, 5);
    });

    if (trend.length > 0) {
      ws.autoFilter = {
        from: `A${headerRow}`,
        to: `E${headerRow + trend.length}`,
      };
    }

    ws.pageSetup = {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
  }

  private buildProductsSheet(workbook: ExcelJS.Workbook, items: any[]) {
    const ws = workbook.addWorksheet('03 Products');

    ws.views = [{ showGridLines: false, state: 'frozen', ySplit: 7 }];

    // ws.columns = [{ width: 10 }, { width: 42 }, { width: 20 }, { width: 18 }];
    ws.columns = [
      { width: 10 },
      { width: 42 },
      { width: 20 },
      { width: 12 },
      { width: 18 },
    ];

    this.addSheetHeader(
      ws,
      'TOP SELLING ITEMS',
      'Best-performing products by quantity',
    );

    const headerRow = 7;

    // ['Rank', 'Item', 'Quantity Sold', 'Share'].forEach((value, index) => {
    ['Rank', 'Item', 'Quantity Sold', 'Unit', 'Share'].forEach(
      (value, index) => {
        const cell = ws.getCell(headerRow, index + 1);
        cell.value = value;
        this.styleTableHeader(cell);
      },
    );

    const totalSold = items.reduce(
      (sum, item) => sum + Number(item.totalSold || 0),
      0,
    );

    items.forEach((item, index) => {
      const row = headerRow + 1 + index;
      const quantity = Number(item.totalSold || 0);

      ws.getCell(row, 1).value = index + 1;
      ws.getCell(row, 2).value = item.itemName;
      ws.getCell(row, 3).value = quantity;
      // ws.getCell(row, 4).value = totalSold === 0 ? 0 : quantity / totalSold;
      ws.getCell(row, 4).value = item.unit || '-';
      ws.getCell(row, 5).value = totalSold === 0 ? 0 : quantity / totalSold;

      ws.getCell(row, 4).numFmt = '0.0%';

      this.styleTableRow(ws, row, 4);

      ws.getCell(row, 3).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: {
          argb: index === 0 ? 'FFFFF4D6' : argb(this.COLORS.surface),
        },
      };
    });

    if (items.length > 0) {
      ws.autoFilter = {
        from: `A${headerRow}`,
        to: `E${headerRow + items.length}`,
      };
    }

    ws.pageSetup = {
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
  }

  private buildPaymentsSheet(workbook: ExcelJS.Workbook, payments: any[]) {
    const ws = workbook.addWorksheet('04 Payments');

    ws.views = [{ showGridLines: false, state: 'frozen', ySplit: 7 }];

    ws.columns = [{ width: 28 }, { width: 20 }, { width: 18 }];

    this.addSheetHeader(
      ws,
      'PAYMENT METHODS',
      'Transaction distribution by payment method',
    );

    const headerRow = 7;

    ['Payment Method', 'Transactions', 'Share'].forEach((value, index) => {
      const cell = ws.getCell(headerRow, index + 1);
      cell.value = value;
      this.styleTableHeader(cell);
    });

    payments.forEach((payment, index) => {
      const row = headerRow + 1 + index;

      ws.getCell(row, 1).value = payment.method;
      ws.getCell(row, 2).value = Number(payment.count || 0);
      ws.getCell(row, 3).value = this.parsePercentage(payment.percentage);

      ws.getCell(row, 3).numFmt = '0.0%';

      this.styleTableRow(ws, row, 3);
    });

    if (payments.length > 0) {
      ws.autoFilter = {
        from: `A${headerRow}`,
        to: `C${headerRow + payments.length}`,
      };
    }

    ws.pageSetup = {
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
  }

  private buildExpensesSheet(workbook: ExcelJS.Workbook, expenses: any[]) {
    const ws = workbook.addWorksheet('05 Expenses');

    ws.views = [{ showGridLines: false, state: 'frozen', ySplit: 7 }];

    ws.columns = [{ width: 28 }, { width: 22 }, { width: 20 }, { width: 18 }];

    this.addSheetHeader(
      ws,
      'EXPENSE BREAKDOWN',
      'Expenses grouped by transaction category',
    );

    const headerRow = 7;

    ['Category', 'Amount', 'Transactions', 'Share'].forEach((value, index) => {
      const cell = ws.getCell(headerRow, index + 1);
      cell.value = value;
      this.styleTableHeader(cell);
    });

    const total = expenses.reduce(
      (sum, expense) => sum + Number(expense.total || 0),
      0,
    );

    expenses.forEach((expense, index) => {
      const row = headerRow + 1 + index;
      const amount = Number(expense.total || 0);

      ws.getCell(row, 1).value = this.categoryLabel(expense.category);
      ws.getCell(row, 2).value = amount;
      ws.getCell(row, 3).value = Number(expense.count || 0);
      ws.getCell(row, 4).value = total === 0 ? 0 : amount / total;

      ws.getCell(row, 2).numFmt = '"Rp" #,##0';
      ws.getCell(row, 4).numFmt = '0.0%';

      this.styleTableRow(ws, row, 4);

      ws.getCell(row, 2).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: this.COLORS.surface },
      };
    });

    if (expenses.length > 0) {
      ws.autoFilter = {
        from: `A${headerRow}`,
        to: `D${headerRow + expenses.length}`,
      };
    }

    ws.pageSetup = {
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
  }

  private buildTransactionDetailSheet(
    workbook: ExcelJS.Workbook,
    transactions: any[],
  ) {
    const ws = workbook.addWorksheet('06 Transaction Detail');

    ws.views = [{ showGridLines: false, state: 'frozen', ySplit: 7 }];
    ws.columns = [
      { width: 18 },
      { width: 10 },
      { width: 20 },
      { width: 36 },
      { width: 18 },
      { width: 18 },
    ];

    this.addSheetHeader(
      ws,
      'TRANSACTION DETAIL',
      'Full list of transactions in the selected period',
    );

    const headerRow = 7;
    [
      'Date',
      'Type',
      'Category',
      'Description',
      'Payment Method',
      'Amount',
    ].forEach((value, index) => {
      const cell = ws.getCell(headerRow, index + 1);
      cell.value = value;
      this.styleTableHeader(cell);
    });

    transactions.forEach((tx, index) => {
      const row = headerRow + 1 + index;

      ws.getCell(row, 1).value = formatWibDateTime(new Date(tx.createdAt));
      ws.getCell(row, 2).value = tx.type;
      ws.getCell(row, 3).value = this.categoryLabel(tx.category);
      ws.getCell(row, 4).value = tx.description || '-';
      ws.getCell(row, 5).value = tx.paymentMethod || '-';
      ws.getCell(row, 6).value = tx.amount;

      this.styleTableRow(ws, row, 6);

      ws.getCell(row, 6).numFmt = '"Rp" #,##0';
      ws.getCell(row, 6).font = {
        name: 'Aptos',
        size: 9,
        bold: true,
        color: { argb: tx.type === 'IN' ? this.COLORS.green : this.COLORS.red },
      };
    });

    if (transactions.length > 0) {
      ws.autoFilter = {
        from: `A${headerRow}`,
        to: `F${headerRow + transactions.length}`,
      };
    }

    ws.pageSetup = {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
  }

  private buildAssetsSheet(workbook: ExcelJS.Workbook, assets: any[]) {
    const ws = workbook.addWorksheet('07 Assets');

    ws.views = [{ showGridLines: false, state: 'frozen', ySplit: 7 }];
    ws.columns = [
      { width: 32 },
      { width: 20 },
      { width: 16 },
      { width: 16 },
      { width: 24 },
    ];

    this.addSheetHeader(
      ws,
      'ASSET DEPRECIATION',
      'Depreciation per asset for the selected period',
    );

    const headerRow = 7;
    [
      'Asset Name',
      'Purchase Cost',
      'Purchase Date',
      'Useful Life',
      'Depreciation This Period',
    ].forEach((value, index) => {
      const cell = ws.getCell(headerRow, index + 1);
      cell.value = value;
      this.styleTableHeader(cell);
    });

    assets.forEach((asset, index) => {
      const row = headerRow + 1 + index;

      ws.getCell(row, 1).value = asset.name;
      ws.getCell(row, 2).value = asset.purchaseCost;
      ws.getCell(row, 3).value = this.formatDate(
        new Date(asset.purchaseDate).toISOString().slice(0, 10),
      );
      ws.getCell(row, 4).value = `${asset.usefulLifeMonths} bulan`;
      ws.getCell(row, 5).value = asset.depreciationThisPeriod;

      ws.getCell(row, 2).numFmt = '"Rp" #,##0';
      ws.getCell(row, 5).numFmt = '"Rp" #,##0';

      this.styleTableRow(ws, row, 5);

      ws.getCell(row, 5).font = {
        name: 'Aptos',
        size: 9,
        bold: true,
        color: { argb: this.COLORS.orange },
      };
    });

    if (assets.length === 0) {
      ws.mergeCells(`A${headerRow + 1}:E${headerRow + 1}`);

      // V1
      /* ws.getCell(headerRow + 1).value = 'Belum ada aset tercatat.';
      ws.getCell(headerRow + 1).font = { */

      // V2
      ws.getCell(`A${headerRow + 1}`).value = 'Belum ada aset tercatat.';
      ws.getCell(`A${headerRow + 1}`).font = {
        size: 9,
        color: { argb: this.COLORS.muted },
        italic: true,
      };
      // ws.getCell(headerRow + 1).alignment = { horizontal: 'center' };
      ws.getCell(`A${headerRow + 1}`).alignment = { horizontal: 'center' };
    }

    const total = assets.reduce((sum, a) => sum + a.depreciationThisPeriod, 0);
    if (assets.length > 0) {
      const totalRow = headerRow + 1 + assets.length;
      ws.mergeCells(`A${totalRow}:D${totalRow}`);
      ws.getCell(`A${totalRow}`).value = 'Total Depreciation';
      ws.getCell(`A${totalRow}`).font = {
        name: 'Aptos',
        size: 9,
        bold: true,
        color: { argb: this.COLORS.text },
      };
      ws.getCell(`E${totalRow}`).value = total;
      ws.getCell(`E${totalRow}`).numFmt = '"Rp" #,##0';
      ws.getCell(`E${totalRow}`).font = {
        name: 'Aptos',
        size: 10,
        bold: true,
        color: { argb: this.COLORS.orange },
      };

      ws.autoFilter = {
        from: `A${headerRow}`,
        to: `E${headerRow + assets.length}`,
      };
    }

    ws.pageSetup = {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    };
  }

  private addKpiCard(
    ws: ExcelJS.Worksheet,
    range: string,
    label: string,
    value: number,
    color: string,
    type: 'currency' | 'number',
  ) {
    /* ws.mergeCells(range);

    const startCell = range.split(':')[0];
    const start = ws.getCell(startCell);

    start.value = `${label}\n${type === 'currency' ? this.formatCurrency(value) : this.formatNumber(value)}`;

    start.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };

    start.font = {
      name: 'Aptos',
      size: 12,
      bold: true,
      color: { argb: argb(color) },
    };

    start.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: COLORS.white },
    };

    start.border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    }; */

    const [startAddr, endAddr] = range.split(':');
    const startCol = startAddr.replace(/\d/g, '');
    const startRow = Number(startAddr.replace(/\D/g, ''));
    const endCol = endAddr.replace(/\d/g, '');

    ws.mergeCells(`${startCol}${startRow}:${endCol}${startRow}`);
    ws.mergeCells(`${startCol}${startRow + 1}:${endCol}${startRow + 1}`);
    ws.mergeCells(`${startCol}${startRow + 2}:${endCol}${startRow + 2}`);

    const labelCell = ws.getCell(`${startCol}${startRow + 1}`);
    labelCell.value = label;
    labelCell.font = {
      name: 'Aptos',
      size: 8,
      bold: true,
      color: { argb: argb(this.COLORS.muted) },
    };
    labelCell.alignment = { vertical: 'middle', horizontal: 'center' };

    const valueCell = ws.getCell(`${startCol}${startRow + 2}`);
    valueCell.value =
      type === 'currency'
        ? this.formatCurrency(value)
        : this.formatNumber(value);
    valueCell.font = {
      name: 'Aptos',
      size: 13,
      bold: true,
      color: { argb: argb(color) },
    };
    valueCell.alignment = { vertical: 'middle', horizontal: 'center' };

    for (let r = startRow; r <= startRow + 2; r++) {
      ws.getRow(r).height = r === startRow ? 6 : r === startRow + 1 ? 14 : 24;
      ws.getCell(`${startCol}${r}`).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: argb(r === startRow ? color : this.COLORS.white) },
      };
      ws.getCell(`${startCol}${r}`).border = {
        left: { style: 'thin', color: { argb: argb(this.COLORS.border) } },
        right: { style: 'thin', color: { argb: argb(this.COLORS.border) } },
      };
      if (r === startRow + 2) {
        ws.getCell(`${startCol}${r}`).border = {
          left: { style: 'thin', color: { argb: argb(this.COLORS.border) } },
          right: { style: 'thin', color: { argb: argb(this.COLORS.border) } },
          bottom: { style: 'thin', color: { argb: argb(this.COLORS.border) } },
        };
      }
    }
  }

  private addSectionTitle(ws: ExcelJS.Worksheet, range: string, title: string) {
    ws.mergeCells(range);

    const cell = ws.getCell(range.split(':')[0]);
    cell.value = title;

    cell.font = {
      name: 'Aptos',
      size: 10,
      bold: true,
      color: { argb: this.COLORS.navy },
    };

    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: this.COLORS.surface },
    };

    cell.alignment = {
      vertical: 'middle',
      horizontal: 'left',
    };
  }

  private addSheetHeader(
    ws: ExcelJS.Worksheet,
    title: string,
    subtitle: string,
  ) {
    ws.mergeCells('A1:E1');
    ws.getCell('A1').value = title;
    ws.getCell('A1').font = {
      name: 'Aptos Display',
      size: 18,
      bold: true,
      color: { argb: this.COLORS.navy },
    };

    ws.mergeCells('A2:E2');
    ws.getCell('A2').value = subtitle;
    ws.getCell('A2').font = {
      name: 'Aptos',
      size: 9,
      color: { argb: this.COLORS.muted },
    };
  }

  private styleTableHeader(cell: ExcelJS.Cell) {
    cell.font = {
      name: 'Aptos',
      size: 9,
      bold: true,
      color: { argb: this.COLORS.white },
    };

    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: this.COLORS.navy },
    };

    cell.alignment = {
      vertical: 'middle',
      horizontal: 'left',
    };

    cell.border = {
      bottom: {
        style: 'thin',
        color: { argb: this.COLORS.border },
      },
    };
  }

  private styleTableRow(ws: ExcelJS.Worksheet, row: number, columns: number) {
    for (let col = 1; col <= columns; col++) {
      const cell = ws.getCell(row, col);

      cell.font = {
        name: 'Aptos',
        size: 9,
        color: { argb: this.COLORS.text },
      };

      cell.border = {
        bottom: {
          style: 'hair',
          color: { argb: this.COLORS.border },
        },
      };

      if (row % 2 === 0) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFFAFBFC' },
        };
      }
    }
  }

  private formatCurrency(value: number) {
    const rounded = Math.round(value);
    if (rounded === 0) return 'Rp0';
    const formatted = new Intl.NumberFormat('id-ID').format(Math.abs(rounded));
    return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
  }

  private formatNumber(value: number) {
    return new Intl.NumberFormat('id-ID').format(value);
  }

  private formatDate(value: string) {
    const date = this.parseDate(value);

    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  }

  private formatDateTime(date: Date) {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }

  private parseDate(value: string) {
    return new Date(`${value}T00:00:00`);
  }

  private parsePercentage(value: string) {
    const parsed = Number.parseFloat(value);

    return Number.isFinite(parsed) ? parsed / 100 : 0;
  }

  private categoryLabel(category: string) {
    const labels: Record<string, string> = {
      EXPENSE: 'Operasional',
      CAPEX: 'Aset/Modal',
      ADJUSTMENT: 'Penyesuaian',
      FUND_OUT: 'Modal Keluar',
      OTHER: 'Lainnya',
      INVENTORY_PURCHASE: 'Pembelian Stok',
    };

    return labels[category] ?? category;
  }
}
