// cotebek/src/reports/order-duration-reports.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, and, inArray, desc } from 'drizzle-orm';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

interface DurationSample {
  orderNumber: string;
  itemName: string;
  teamMemberName: string | null;
  durationHours: number;
}

@Injectable()
export class OrderDurationReportsService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async getDurationAnomalies(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const doneOrders = await this.db
      .select({
        id: schema.orders.id,
        orderNumber: schema.orders.orderNumber,
        createdAt: schema.orders.createdAt,
        teamMemberName: schema.teamMembers.name,
      })
      .from(schema.orders)
      .leftJoin(
        schema.teamMembers,
        eq(schema.orders.teamMemberId, schema.teamMembers.id),
      )
      .where(
        and(
          eq(schema.orders.appId, appId),
          eq(schema.orders.status, 'DONE'),
          ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
        ),
      );

    if (doneOrders.length === 0) {
      return { message: 'No completed orders in this period.', data: [] };
    }

    const orderIds = doneOrders.map((o) => o.id);

    const items = await this.db
      .select({
        orderId: schema.orderItems.orderId,
        itemName: schema.orderItems.itemName,
        subtotal: schema.orderItems.subtotal,
      })
      .from(schema.orderItems)
      .where(inArray(schema.orderItems.orderId, orderIds));

    const itemNameByOrder = new Map<string, string>();

    // V1
    /* items.forEach((i) => {
      // ambil item pertama tiap order as representative category.
      // order multi-item beda jenis bakal kurang akurat -- oke buat v1.
      if (!itemNameByOrder.has(i.orderId))
        itemNameByOrder.set(i.orderId, i.itemName);
    }); */

    // V2
    const bestSubtotalByOrder = new Map<string, number>();
    items.forEach((i) => {
      // ambil item dgn subtotal terbesar sbg representative "servis utama" order ini
      // -- proxy, bukan data eksplisit; add-on biasanya lebih murah dari servis utama.
      const subtotal = Number(i.subtotal);
      const current = bestSubtotalByOrder.get(i.orderId) ?? -1;
      if (subtotal > current) {
        bestSubtotalByOrder.set(i.orderId, subtotal);
        itemNameByOrder.set(i.orderId, i.itemName);
      }
    });

    const transitions = await this.db
      .select({
        entityId: schema.auditLogs.entityId,
        after: schema.auditLogs.after,
        createdAt: schema.auditLogs.createdAt,
      })
      .from(schema.auditLogs)
      .where(
        and(
          eq(schema.auditLogs.entity, 'orders'),
          eq(schema.auditLogs.action, AUDIT_ACTIONS.UPDATE_ORDER_STATUS),
          inArray(schema.auditLogs.entityId, orderIds),
        ),
      )
      .orderBy(schema.auditLogs.createdAt); // ascending

    const doneAtByOrder = new Map<string, Date>();
    transitions.forEach((row) => {
      if (!row.entityId || doneAtByOrder.has(row.entityId)) return; // ambil yang paling awal
      if ((row.after as any)?.status === 'DONE') {
        doneAtByOrder.set(row.entityId, row.createdAt!);
      }
    });

    const samples: DurationSample[] = [];
    for (const order of doneOrders) {
      const doneAt = doneAtByOrder.get(order.id);
      if (!doneAt || !order.createdAt) continue; // gak ketemu jejak audit-nya, skip
      samples.push({
        orderNumber: order.orderNumber,
        itemName: itemNameByOrder.get(order.id) ?? 'Unknown',
        teamMemberName: order.teamMemberName,
        durationHours: (doneAt.getTime() - order.createdAt.getTime()) / 3600000,
      });
    }

    const byItem = new Map<string, number[]>();
    samples.forEach((s) => {
      const arr = byItem.get(s.itemName) ?? [];
      arr.push(s.durationHours);
      byItem.set(s.itemName, arr);
    });

    const baseline = new Map<
      string,
      { mean: number; stddev: number; n: number }
    >();
    byItem.forEach((durations, itemName) => {
      const n = durations.length;
      const mean = durations.reduce((a, b) => a + b, 0) / n;
      const variance = durations.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
      baseline.set(itemName, { mean, stddev: Math.sqrt(variance), n });
    });

    const anomalies = samples
      .map((s) => {
        const b = baseline.get(s.itemName);
        if (!b || b.n < 3 || b.stddev === 0) return null; // butuh minimal 3 sample biar valid
        const zScore = (s.durationHours - b.mean) / b.stddev;
        if (Math.abs(zScore) < 1.5) return null; // threshold, bisa di-tune kalau kebanyakan/kekurangan noise
        return {
          orderNumber: s.orderNumber,
          itemName: s.itemName,
          teamMemberName: s.teamMemberName ?? 'Unassigned',
          actualHours: Math.round(s.durationHours * 10) / 10,
          baselineAvgHours: Math.round(b.mean * 10) / 10,
          direction: zScore < 0 ? 'FASTER_THAN_USUAL' : 'SLOWER_THAN_USUAL',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return {
      message: 'Order duration anomalies successfully calculated.',
      data: anomalies,
    };
  }
}
