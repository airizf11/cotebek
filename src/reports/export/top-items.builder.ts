// cotebek/src/reports/export/top-items.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, desc, eq, ne, sql, sum } from 'drizzle-orm';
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
export class TopItemsBuilder implements SectionBuilder {
  key = 'top-items';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const data = await this.db
      .select({
        itemName: schema.orderItems.itemName,
        qty: sum(schema.orderItems.qty),
        revenue: sum(schema.orderItems.subtotal),
        unit: sql<string | null>`MAX(${schema.items.unit})`,
      })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orderItems.orderId, schema.orders.id))
      .leftJoin(schema.items, eq(schema.orderItems.itemId, schema.items.id))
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
      .groupBy(schema.orderItems.itemName)
      .orderBy(desc(sum(schema.orderItems.qty)));

    const totalRevenue = data.reduce(
      (acc, r) => acc + Number(r.revenue || 0),
      0,
    );

    const rows = data.map((r, i) => {
      const revenue = Number(r.revenue || 0);
      return {
        rank: i + 1,
        itemName: r.itemName,
        qty: Number(r.qty || 0),
        unit: r.unit ?? '-',
        revenue,
        share: totalRevenue === 0 ? 0 : revenue / totalRevenue,
      };
    });

    return {
      meta: {
        title: t(lang, 'topItemsTitle'),
        note: t(lang, 'topItemsNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'rank', label: t(lang, 'rank'), type: 'number', width: 12 },
        {
          key: 'itemName',
          label: t(lang, 'itemName'),
          type: 'text',
          width: 36,
        },
        { key: 'qty', label: t(lang, 'qtySold'), type: 'number', width: 16 },
        { key: 'unit', label: t(lang, 'unit'), type: 'text', width: 12 },
        {
          key: 'revenue',
          label: t(lang, 'itemRevenue'),
          type: 'currency',
          width: 18,
        },
        { key: 'share', label: t(lang, 'share'), type: 'percent', width: 12 },
      ],
      rows,
      totals: { revenue: totalRevenue },
    };
  }
}
