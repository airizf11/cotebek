// cotebek/src/reports/export/omset.builder.ts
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

@Injectable()
export class SalesBuilder implements SectionBuilder {
  key = 'sales';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const orders = await this.db
      .select({
        orderNumber: schema.orders.orderNumber,
        createdAt: schema.orders.createdAt,
        customerName: schema.customers.name,
        totalAmount: schema.orders.totalAmount,
        discountAmount: schema.orders.discountAmount,
        finalAmount: schema.orders.finalAmount,
        totalCogs: schema.orders.totalCogs,
        paymentStatus: schema.orders.paymentStatus,
      })
      .from(schema.orders)
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .where(
        and(
          eq(schema.orders.appId, ctx.appId),
          ne(schema.orders.status, 'CANCELLED'),
          ...buildWibDateFilters(
            schema.orders.createdAt,
            ctx.startDate,
            ctx.endDate,
          ),
        ),
      )
      .orderBy(asc(schema.orders.createdAt));

    const rows = orders.map((o) => ({
      invoice: o.orderNumber,
      date: o.createdAt,
      customer: o.customerName ?? t(lang, 'noName'),
      subTotal: Number(o.totalAmount || 0),
      discount: Number(o.discountAmount || 0),
      total: Number(o.finalAmount || 0),
      payment: o.paymentStatus === 'PAID' ? t(lang, 'paid') : t(lang, 'unpaid'),
    }));

    const sum = (key: 'subTotal' | 'discount' | 'total') =>
      rows.reduce((acc, r) => acc + r[key], 0);

    return {
      meta: {
        title: t(lang, 'salesTitle'),
        note: t(lang, 'salesNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'invoice', label: t(lang, 'invoice'), type: 'text', width: 18 },
        { key: 'date', label: t(lang, 'date'), type: 'date', width: 14 },
        {
          key: 'customer',
          label: t(lang, 'customer'),
          type: 'text',
          width: 24,
        },
        {
          key: 'subTotal',
          label: t(lang, 'subTotal'),
          type: 'currency',
          width: 14,
        },
        {
          key: 'discount',
          label: t(lang, 'discount'),
          type: 'currency',
          width: 14,
        },
        { key: 'total', label: t(lang, 'total'), type: 'currency', width: 14 },
        { key: 'payment', label: t(lang, 'payment'), type: 'text', width: 14 },
      ],
      rows,
      numbered: true,
      totals: {
        subTotal: sum('subTotal'),
        discount: sum('discount'),
        total: sum('total'),
        unpaid: orders
          .filter((o) => o.paymentStatus !== 'PAID')
          .reduce((acc, o) => acc + Number(o.finalAmount || 0), 0),
        cogs: orders.reduce((acc, o) => acc + Number(o.totalCogs || 0), 0),
      },
    };
  }
}
