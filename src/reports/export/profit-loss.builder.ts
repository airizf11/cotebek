// cotebek/src/reports/export/profit-loss.builder.ts
import { Injectable } from '@nestjs/common';
import { SalesBuilder } from './sales.builder';
import { ExpenseBuilder } from './expense.builder';
import { DepreciationBuilder } from './depreciation.builder';
import { SummaryBuilder } from './summary.builder';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

@Injectable()
export class ProfitLossBuilder implements SectionBuilder {
  key = 'profit-loss';

  constructor(
    private readonly sales: SalesBuilder,
    private readonly expense: ExpenseBuilder,
    private readonly depreciation: DepreciationBuilder,
    private readonly summary: SummaryBuilder,
  ) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const current = await this.buildPeriod(ctx);
    if (!ctx.compare) return current;

    const previous = await this.buildPeriod({
      ...ctx,
      startDate: ctx.compare.startDate,
      endDate: ctx.compare.endDate,
      periodLabel: ctx.compare.periodLabel,
    });
    return this.summary.merge(current, previous, ctx.lang);
  }

  private async buildPeriod(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const [sales, expense, depreciation] = await Promise.all([
      this.sales.build(ctx),
      this.expense.build(ctx),
      this.depreciation.build(ctx),
    ]);

    const revenue = sales.totals?.total ?? 0;
    const cogs = sales.totals?.cogs ?? 0;
    const grossProfit = revenue - cogs;
    const operating = expense.totals?.operating ?? 0;
    const depreciationTotal = depreciation.totals?.depreciation ?? 0;
    const netProfit = grossProfit - operating - depreciationTotal;
    const stock = expense.totals?.stock ?? 0;
    const capex = expense.totals?.capex ?? 0;

    const warnings: string[] = [];
    if (cogs === 0 && stock > 0) warnings.push(t(lang, 'plCogsWarning'));
    if (capex > 0 && depreciationTotal === 0) {
      warnings.push(t(lang, 'plCapexWarning'));
    }
    // const note = [t(lang, 'profitLossNote'), ...warnings].join(' ');

    return {
      meta: {
        title: t(lang, 'profitLossTitle'),
        // note: t(lang, 'profitLossNote'),
        note: t(lang, 'profitLossNote'),
        warnings,
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'item', label: t(lang, 'item'), type: 'text', width: 24 },
        {
          key: 'amount',
          label: t(lang, 'amount'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'explanation',
          label: t(lang, 'explanation'),
          type: 'text',
          width: 64,
        },
      ],
      rows: [
        // V1
        /* {
          item: t(lang, 'sumSales'),
          amount: revenue,
          explanation: t(lang, 'sumSalesDesc'),
        },
        {
          item: t(lang, 'plCogs'),
          amount: -cogs,
          explanation: t(lang, 'plCogsDesc'),
        },
        {
          item: t(lang, 'plGross'),
          amount: grossProfit,
          explanation: t(lang, 'plGrossDesc'),
        },
        {
          item: t(lang, 'plOpex'),
          amount: -operating,
          explanation: t(lang, 'plOpexDesc'),
        },
        {
          item: t(lang, 'plDep'),
          amount: -depreciationTotal,
          explanation: t(lang, 'plDepDesc'),
        },
        {
          item: t(lang, 'plNet'),
          amount: netProfit,
          explanation: t(lang, 'plNetDesc'),
        }, */

        // V2
        {
          id: 'revenue',
          item: t(lang, 'sumSales'),
          amount: revenue,
          explanation: t(lang, 'sumSalesDesc'),
        },
        {
          id: 'cogs',
          item: t(lang, 'plCogs'),
          amount: -cogs,
          explanation: t(lang, 'plCogsDesc'),
        },
        {
          id: 'gross',
          item: t(lang, 'plGross'),
          amount: grossProfit,
          explanation: t(lang, 'plGrossDesc'),
        },
        {
          id: 'opex',
          item: t(lang, 'plOpex'),
          amount: -operating,
          explanation: t(lang, 'plOpexDesc'),
        },
        {
          id: 'depreciation',
          item: t(lang, 'plDep'),
          amount: -depreciationTotal,
          explanation: t(lang, 'plDepDesc'),
        },
        {
          id: 'net',
          item: t(lang, 'plNet'),
          amount: netProfit,
          explanation: t(lang, 'plNetDesc'),
        },
      ],
      stats: { orders: sales.rows.length },
    };
  }
}
