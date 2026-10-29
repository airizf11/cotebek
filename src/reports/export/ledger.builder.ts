// cotebek/src/reports/export/ledger.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { alias } from 'drizzle-orm/pg-core';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import * as schema from '../../database/schema';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';
import { categoryLabel, t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

@Injectable()
export class LedgerBuilder implements SectionBuilder {
  key = 'ledger';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const txMember = alias(schema.teamMembers, 'tx_member');
    const txUser = alias(schema.users, 'tx_user');

    const data = await this.db
      .select({
        txNumber: schema.transactions.txNumber,
        createdAt: schema.transactions.createdAt,
        type: schema.transactions.type,
        category: schema.transactions.category,
        description: schema.transactions.description,
        paymentMethod: schema.transactions.paymentMethod,
        amount: schema.transactions.amount,
        memberName: txMember.name,
        userName: txUser.name,
      })
      .from(schema.transactions)
      .leftJoin(txMember, eq(schema.transactions.teamMemberId, txMember.id))
      .leftJoin(txUser, eq(schema.transactions.handledBy, txUser.id))
      .where(
        and(
          eq(schema.transactions.appId, ctx.appId),
          eq(schema.transactions.paymentStatus, 'PAID'),
          isNull(schema.transactions.deletedAt),
          ...buildWibDateFilters(
            schema.transactions.createdAt,
            ctx.startDate,
            ctx.endDate,
          ),
        ),
      )
      .orderBy(asc(schema.transactions.createdAt));

    const rows = data.map((r) => {
      const amount = Number(r.amount || 0);
      return {
        date: r.createdAt,
        txNumber: r.txNumber ?? '-',
        category: categoryLabel(lang, r.category),
        description: r.description ?? '-',
        method: r.paymentMethod ?? '-',
        amountIn: r.type === 'IN' ? amount : null,
        amountOut: r.type === 'OUT' ? amount : null,
        inputBy: r.memberName ?? r.userName ?? '-',
      };
    });

    const sum = (key: 'amountIn' | 'amountOut') =>
      rows.reduce((acc, r) => acc + (r[key] ?? 0), 0);

    return {
      meta: {
        title: t(lang, 'ledgerTitle'),
        note: t(lang, 'ledgerNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'date', label: t(lang, 'date'), type: 'datetime', width: 18 },
        {
          key: 'txNumber',
          label: t(lang, 'txNumber'),
          type: 'text',
          width: 18,
        },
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
        { key: 'method', label: t(lang, 'method'), type: 'text', width: 14 },
        {
          key: 'amountIn',
          label: t(lang, 'amountIn'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'amountOut',
          label: t(lang, 'amountOut'),
          type: 'currency',
          width: 16,
        },
        { key: 'inputBy', label: t(lang, 'inputBy'), type: 'text', width: 16 },
      ],
      rows,
      numbered: true,
      totals: { amountIn: sum('amountIn'), amountOut: sum('amountOut') },
    };
  }
}
