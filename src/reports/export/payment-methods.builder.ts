// cotebek/src/reports/export/payment-methods.builder.ts
import { Injectable } from '@nestjs/common';
import { TransactionsReportsService } from '../transactions-reports.service';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

interface MethodRow {
  countIn: number;
  amountIn: number;
  countOut: number;
  amountOut: number;
}

@Injectable()
export class PaymentMethodsBuilder implements SectionBuilder {
  key = 'payment-methods';

  constructor(
    private readonly transactionsReports: TransactionsReportsService,
  ) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const res = await this.transactionsReports.getPaymentMethodBreakdown(
      ctx.appId,
      ctx.startDate,
      ctx.endDate,
    );

    const methods = new Map<string, MethodRow>();
    const entry = (method: string): MethodRow =>
      methods.get(method) ?? {
        countIn: 0,
        amountIn: 0,
        countOut: 0,
        amountOut: 0,
      };

    for (const r of res.data.in) {
      const e = entry(r.method);
      e.countIn = r.count;
      e.amountIn = r.totalAmount;
      methods.set(r.method, e);
    }
    for (const r of res.data.out) {
      const e = entry(r.method);
      e.countOut = r.count;
      e.amountOut = r.totalAmount;
      methods.set(r.method, e);
    }

    const rows = [...methods.entries()]
      .map(([method, e]) => ({
        method: method === 'UNKNOWN' ? t(lang, 'unknownMethod') : method,
        ...e,
      }))
      .sort((a, b) => b.amountIn + b.amountOut - (a.amountIn + a.amountOut));

    const sum = (key: keyof MethodRow) =>
      rows.reduce((acc, r) => acc + r[key], 0);

    return {
      meta: {
        title: t(lang, 'paymentMethodsTitle'),
        note: t(lang, 'paymentMethodsNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'method', label: t(lang, 'method'), type: 'text', width: 24 },
        {
          key: 'countIn',
          label: t(lang, 'countIn'),
          type: 'number',
          width: 18,
        },
        {
          key: 'amountIn',
          label: t(lang, 'amountIn'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'countOut',
          label: t(lang, 'countOut'),
          type: 'number',
          width: 18,
        },
        {
          key: 'amountOut',
          label: t(lang, 'amountOut'),
          type: 'currency',
          width: 16,
        },
      ],
      rows,
      totals: {
        countIn: sum('countIn'),
        amountIn: sum('amountIn'),
        countOut: sum('countOut'),
        amountOut: sum('amountOut'),
      },
    };
  }
}
