// cotebek/src/reports/export/cash-summary.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq, inArray, isNull, sum } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import * as schema from '../../database/schema';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';
import {
  PASS_THROUGH_IN,
  PASS_THROUGH_OUT,
} from 'src/common/constants/transaction-categories.constant';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class CashSummaryBuilder implements SectionBuilder {
  key = 'cash-summary';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const base = [
      eq(schema.transactions.appId, ctx.appId),
      eq(schema.transactions.paymentStatus, 'PAID'),
      isNull(schema.transactions.deletedAt),
    ];

    const [inPeriod, fundsToEnd] = await Promise.all([
      this.db
        .select({
          type: schema.transactions.type,
          category: schema.transactions.category,
          total: sum(schema.transactions.amount),
        })
        .from(schema.transactions)
        .where(
          and(
            ...base,
            ...buildWibDateFilters(
              schema.transactions.createdAt,
              ctx.startDate,
              ctx.endDate,
            ),
          ),
        )
        .groupBy(schema.transactions.type, schema.transactions.category),

      this.db
        .select({
          category: schema.transactions.category,
          total: sum(schema.transactions.amount),
        })
        .from(schema.transactions)
        .where(
          and(
            ...base,
            /* inArray(schema.transactions.category, [
              'FUND_IN',
              'FUND_OUT',
              'LOAN_IN',
              'LOAN_OUT',
            ]), */
            inArray(schema.transactions.category, [
              ...PASS_THROUGH_IN,
              ...PASS_THROUGH_OUT,
            ]),
            ...buildWibDateFilters(
              schema.transactions.createdAt,
              undefined,
              ctx.endDate,
            ),
          ),
        )
        .groupBy(schema.transactions.category),
    ]);

    let income = 0;
    let expense = 0;
    let fundIn = 0;
    let fundOut = 0;
    for (const r of inPeriod) {
      const total = Number(r.total || 0);
      if (r.category === 'ADJUSTMENT') continue;

      /* if (r.category === 'FUND_IN') fundIn += total;
      else if (r.category === 'FUND_OUT') fundOut += total;
      if (r.category === 'FUND_IN' || r.category === 'LOAN_IN') fundIn += total;
      else if (r.category === 'FUND_OUT' || r.category === 'LOAN_OUT')
        fundOut += total; */
      if ((PASS_THROUGH_IN as readonly string[]).includes(r.category))
        fundIn += total;
      else if ((PASS_THROUGH_OUT as readonly string[]).includes(r.category))
        fundOut += total;
      else if (r.type === 'IN') income += total;
      else expense += total;
    }

    /* const allFund = (category: string) =>
      Number(fundsToEnd.find((r) => r.category === category)?.total || 0);
    const outstanding = allFund('FUND_OUT') - allFund('FUND_IN'); */
    const allFund = (...categories: string[]) =>
      fundsToEnd
        .filter((r) => categories.includes(r.category))
        .reduce((acc, r) => acc + Number(r.total || 0), 0);
    /* const outstanding =
      allFund('FUND_OUT', 'LOAN_OUT') - allFund('FUND_IN', 'LOAN_IN'); */
    const outstanding =
      allFund(...PASS_THROUGH_OUT) - allFund(...PASS_THROUGH_IN);

    const days = Math.max(
      1,
      Math.round(
        (Date.parse(ctx.endDate.slice(0, 10)) -
          Date.parse(ctx.startDate.slice(0, 10))) /
          DAY_MS,
      ) + 1,
    );

    return {
      meta: {
        title: t(lang, 'cashSummaryTitle'),
        note: t(lang, 'cashSummaryNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'item', label: t(lang, 'item'), type: 'text', width: 32 },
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
          width: 70,
        },
      ],
      rows: [
        {
          id: 'income',
          item: t(lang, 'csIncome'),
          amount: income,
          explanation: t(lang, 'csIncomeDesc'),
        },
        {
          id: 'expense',
          item: t(lang, 'csExpense'),
          amount: expense,
          explanation: t(lang, 'csExpenseDesc'),
        },
        {
          id: 'net',
          item: t(lang, 'csNet'),
          amount: income - expense,
          explanation: t(lang, 'csNetDesc'),
        },
        {
          id: 'fundOut',
          item: t(lang, 'csFundOut'),
          amount: fundOut,
          explanation: t(lang, 'csFundOutDesc'),
        },
        {
          id: 'fundIn',
          item: t(lang, 'csFundIn'),
          amount: fundIn,
          explanation: t(lang, 'csFundInDesc'),
        },
        {
          id: 'fundBalance',
          item: t(lang, 'csFundBalance'),
          amount: outstanding,
          explanation: t(lang, 'csFundBalanceDesc'),
        },
        {
          id: 'avgExpense',
          item: t(lang, 'csAvgExpense'),
          amount: Math.round(expense / days),
          explanation: t(lang, 'csAvgExpenseDesc'),
        },
      ],
      stats: { days },
    };
  }
}
