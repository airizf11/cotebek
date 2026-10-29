// cotebek/src/reports/export/pengeluaran.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, asc, eq, isNull, ne } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import * as schema from '../../database/schema';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';
import { NON_OPERATING_OUT } from 'src/common/constants/transaction-categories.constant';
import { categoryLabel, t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

// Uang keluar yang bukan biaya operasional (tidak mengurangi untung).
// const NON_OPERATING: string[] = ['INVENTORY_PURCHASE', 'CAPEX', 'FUND_OUT'];
/* const NON_OPERATING: string[] = [
  'INVENTORY_PURCHASE',
  'CAPEX',
  'FUND_OUT',
  'LOAN_OUT',
]; */

@Injectable()
export class ExpenseBuilder implements SectionBuilder {
  key = 'expense';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const data = await this.db
      .select({
        createdAt: schema.transactions.createdAt,
        category: schema.transactions.category,
        description: schema.transactions.description,
        amount: schema.transactions.amount,
        teamMemberName: schema.teamMembers.name,
        userName: schema.users.name,
      })
      .from(schema.transactions)
      .leftJoin(
        schema.teamMembers,
        eq(schema.transactions.teamMemberId, schema.teamMembers.id),
      )
      .leftJoin(
        schema.users,
        eq(schema.transactions.handledBy, schema.users.id),
      )
      .where(
        and(
          eq(schema.transactions.appId, ctx.appId),
          eq(schema.transactions.type, 'OUT'),
          eq(schema.transactions.paymentStatus, 'PAID'),
          ne(schema.transactions.category, 'ADJUSTMENT'),
          isNull(schema.transactions.deletedAt),
          ...buildWibDateFilters(
            schema.transactions.createdAt,
            ctx.startDate,
            ctx.endDate,
          ),
        ),
      )
      .orderBy(asc(schema.transactions.createdAt));

    const rows = data.map((r) => ({
      date: r.createdAt,
      category: categoryLabel(lang, r.category),
      description: r.description ?? '-',
      total: Number(r.amount || 0),
      inputBy: r.teamMemberName ?? r.userName ?? '-',
    }));

    return {
      meta: {
        title: t(lang, 'expenseTitle'),
        note: t(lang, 'expenseNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'date', label: t(lang, 'date'), type: 'date', width: 14 },
        {
          key: 'category',
          label: t(lang, 'category'),
          type: 'text',
          width: 18,
        },
        {
          key: 'description',
          label: t(lang, 'description'),
          type: 'text',
          width: 36,
        },
        { key: 'total', label: t(lang, 'total'), type: 'currency', width: 14 },
        { key: 'inputBy', label: t(lang, 'inputBy'), type: 'text', width: 16 },
      ],
      rows,
      numbered: true,
      // totals: { total: rows.reduce((acc, r) => acc + r.total, 0) },
      totals: {
        total: rows.reduce((acc, r) => acc + r.total, 0),
        operating: data
          // .filter((r) => !NON_OPERATING.includes(r.category))
          .filter(
            (r) =>
              !(NON_OPERATING_OUT as readonly string[]).includes(r.category),
          )
          .reduce((acc, r) => acc + Number(r.amount || 0), 0),
        stock: data
          .filter((r) => r.category === 'INVENTORY_PURCHASE')
          .reduce((acc, r) => acc + Number(r.amount || 0), 0),
        capex: data
          .filter((r) => r.category === 'CAPEX')
          .reduce((acc, r) => acc + Number(r.amount || 0), 0),
      },
    };
  }
}
