// cotebek/src/reports/export/summary.builder.ts
import { Injectable } from '@nestjs/common';
import { SalesBuilder } from './sales.builder';
import { IncomeBuilder } from './income.builder';
import { ExpenseBuilder } from './expense.builder';
import { LedgerBuilder } from './ledger.builder';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportLang,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

@Injectable()
export class SummaryBuilder implements SectionBuilder {
  key = 'summary';

  constructor(
    private readonly sales: SalesBuilder,
    private readonly income: IncomeBuilder,
    private readonly expense: ExpenseBuilder,
    private readonly ledger: LedgerBuilder,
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
    return this.merge(current, previous, ctx.lang);
  }

  private async buildPeriod(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const [sales, income, expense, ledger] = await Promise.all([
      this.sales.build(ctx),
      this.income.build(ctx),
      this.expense.build(ctx),
      this.ledger.build(ctx),
    ]);

    const salesTotal = sales.totals?.total ?? 0;
    const incomeTotal = income.totals?.paidAmount ?? 0;
    const expenseTotal = expense.totals?.total ?? 0;
    const unpaidTotal = sales.totals?.unpaid ?? 0;
    const cashChange =
      (ledger.totals?.amountIn ?? 0) - (ledger.totals?.amountOut ?? 0);
    const otherNet = cashChange - (incomeTotal - expenseTotal);

    return {
      meta: {
        title: t(lang, 'summaryTitle'),
        note: t(lang, 'summaryNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'item', label: t(lang, 'item'), type: 'text', width: 20 },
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
          width: 56,
        },
      ],
      rows: [
        {
          item: t(lang, 'sumSales'),
          amount: salesTotal,
          explanation: t(lang, 'sumSalesDesc'),
        },
        {
          item: t(lang, 'sumIncome'),
          amount: incomeTotal,
          explanation: t(lang, 'sumIncomeDesc'),
        },
        {
          item: t(lang, 'sumExpense'),
          amount: expenseTotal,
          explanation: t(lang, 'sumExpenseDesc'),
        },
        /* {
          item: t(lang, 'sumCashDiff'),
          amount: incomeTotal - expenseTotal,
          explanation: t(lang, 'sumCashDiffDesc'),
        }, */
        {
          item: t(lang, 'sumOther'),
          amount: otherNet,
          explanation: t(lang, 'sumOtherDesc'),
        },
        {
          item: t(lang, 'sumCashDiff'),
          amount: cashChange,
          explanation: t(lang, 'sumCashDiffDesc'),
        },
        {
          item: t(lang, 'sumUnpaid'),
          amount: unpaidTotal,
          explanation: t(lang, 'sumUnpaidDesc'),
        },
      ],
    };
  }

  // private
  merge(
    current: ReportTable,
    previous: ReportTable,
    lang: ReportLang,
  ): ReportTable {
    const rows = current.rows.map((row, i) => {
      const cur = Number(row.amount);
      const prev = Number(previous.rows[i].amount);
      return {
        id: row.id,
        item: row.item,
        amount: cur,
        previous: prev,
        difference: cur - prev,
        change: prev === 0 ? null : (cur - prev) / Math.abs(prev),
        explanation: row.explanation,
      };
    });

    return {
      meta: {
        ...current.meta,
        note: `${current.meta.note ?? ''} ${t(lang, 'comparedWith')} ${previous.meta.periodLabel}.`,
      },
      columns: [
        { key: 'item', label: t(lang, 'item'), type: 'text', width: 20 },
        {
          key: 'amount',
          label: t(lang, 'currentPeriod'),
          type: 'currency',
          width: 18,
        },
        {
          key: 'previous',
          label: t(lang, 'previousPeriod'),
          type: 'currency',
          width: 18,
        },
        {
          key: 'difference',
          label: t(lang, 'difference'),
          type: 'currency',
          width: 16,
        },
        { key: 'change', label: t(lang, 'change'), type: 'percent', width: 12 },
        {
          key: 'explanation',
          label: t(lang, 'explanation'),
          type: 'text',
          width: 56,
        },
      ],
      rows,
      stats: current.stats,
    };
  }
}
