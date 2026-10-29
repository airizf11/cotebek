// cotebek/src/reports/export/receivables.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, asc, eq, ne } from 'drizzle-orm';
import { DRIZZLE } from '../../database/database.module';
import * as schema from '../../database/schema';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';
import { t } from './report-labels';
import type {
  BuildContext,
  ReportTable,
  SectionBuilder,
} from './report-table.types';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class ReceivablesBuilder implements SectionBuilder {
  key = 'receivables';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const data = await this.db
      .select({
        orderNumber: schema.orders.orderNumber,
        createdAt: schema.orders.createdAt,
        customerName: schema.customers.name,
        customerPhone: schema.customers.phone,
        finalAmount: schema.orders.finalAmount,
      })
      .from(schema.orders)
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .where(
        and(
          eq(schema.orders.appId, ctx.appId),
          eq(schema.orders.paymentStatus, 'UNPAID'),
          ne(schema.orders.status, 'CANCELLED'),
          ...buildWibDateFilters(
            schema.orders.createdAt,
            ctx.startDate,
            ctx.endDate,
          ),
        ),
      )
      .orderBy(asc(schema.orders.createdAt));

    const rows = data.map((o) => ({
      invoice: o.orderNumber,
      entryDate: o.createdAt,
      customer: o.customerName ?? t(lang, 'noName'),
      phone: o.customerPhone ?? '-',
      total: Number(o.finalAmount || 0),
      ageDays: o.createdAt
        ? Math.max(
            0,
            Math.floor(
              (ctx.generatedAt.getTime() - o.createdAt.getTime()) / DAY_MS,
            ),
          )
        : 0,
    }));

    return {
      meta: {
        title: t(lang, 'receivablesTitle'),
        note: t(lang, 'receivablesNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'invoice', label: t(lang, 'invoice'), type: 'text', width: 18 },
        {
          key: 'entryDate',
          label: t(lang, 'entryDate'),
          type: 'date',
          width: 14,
        },
        {
          key: 'customer',
          label: t(lang, 'customer'),
          type: 'text',
          width: 24,
        },
        { key: 'phone', label: t(lang, 'phone'), type: 'text', width: 16 },
        { key: 'total', label: t(lang, 'total'), type: 'currency', width: 14 },
        {
          key: 'ageDays',
          label: t(lang, 'ageDays'),
          type: 'number',
          width: 12,
        },
      ],
      rows,
      numbered: true,
      totals: { total: rows.reduce((acc, r) => acc + r.total, 0) },
    };
  }
}
