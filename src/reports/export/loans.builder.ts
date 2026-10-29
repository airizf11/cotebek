// cotebek/src/reports/export/loans.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, eq, inArray, isNull, max, sum } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import * as schema from '../../database/schema';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

interface ContactLoan {
  name: string;
  phone: string | null;
  given: number;
  returned: number;
  lastAt: Date | null;
}

@Injectable()
export class LoansBuilder implements SectionBuilder {
  key = 'loans';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const data = await this.db
      .select({
        customerId: schema.transactions.customerId,
        name: schema.customers.name,
        phone: schema.customers.phone,
        category: schema.transactions.category,
        total: sum(schema.transactions.amount),
        lastAt: max(schema.transactions.createdAt),
      })
      .from(schema.transactions)
      .innerJoin(
        schema.customers,
        eq(schema.transactions.customerId, schema.customers.id),
      )
      .where(
        and(
          eq(schema.transactions.appId, ctx.appId),
          eq(schema.transactions.paymentStatus, 'PAID'),
          isNull(schema.transactions.deletedAt),
          inArray(schema.transactions.category, ['LOAN_OUT', 'LOAN_IN']),
          ...buildWibDateFilters(
            schema.transactions.createdAt,
            undefined,
            ctx.endDate,
          ),
        ),
      )
      .groupBy(
        schema.transactions.customerId,
        schema.customers.name,
        schema.customers.phone,
        schema.transactions.category,
      );

    const byContact = new Map<string, ContactLoan>();
    for (const r of data) {
      if (!r.customerId) continue;
      const entry = byContact.get(r.customerId) ?? {
        name: r.name,
        phone: r.phone,
        given: 0,
        returned: 0,
        lastAt: null,
      };
      const total = Number(r.total || 0);
      if (r.category === 'LOAN_OUT') entry.given += total;
      else entry.returned += total;
      const at = r.lastAt ? new Date(r.lastAt) : null;
      if (at && (!entry.lastAt || at > entry.lastAt)) entry.lastAt = at;
      byContact.set(r.customerId, entry);
    }

    const rows = [...byContact.values()]
      .map((e) => ({
        contact: e.name,
        phone: e.phone ?? '-',
        given: e.given,
        returned: e.returned,
        outstanding: e.given - e.returned,
        lastAt: e.lastAt,
      }))
      .sort(
        (a, b) =>
          b.outstanding - a.outstanding || a.contact.localeCompare(b.contact),
      );

    return {
      meta: {
        title: t(lang, 'loansTitle'),
        note: t(lang, 'loansNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'contact', label: t(lang, 'contact'), type: 'text', width: 26 },
        { key: 'phone', label: t(lang, 'phone'), type: 'text', width: 16 },
        {
          key: 'given',
          label: t(lang, 'loanGiven'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'returned',
          label: t(lang, 'loanReturned'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'outstanding',
          label: t(lang, 'loanOutstanding'),
          type: 'currency',
          width: 16,
        },
        {
          key: 'lastAt',
          label: t(lang, 'lastActivity'),
          type: 'date',
          width: 16,
        },
      ],
      rows,
      numbered: true,
      totals: {
        given: rows.reduce((acc, r) => acc + r.given, 0),
        returned: rows.reduce((acc, r) => acc + r.returned, 0),
        outstanding: rows.reduce((acc, r) => acc + r.outstanding, 0),
      },
    };
  }
}
