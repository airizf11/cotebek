// cotebek/src/reports/staff-activity-reports.service.ts
import { Inject, Injectable } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { eq, and, gte, lte, sum, count, desc, SQL } from 'drizzle-orm';
import { buildWibDateFilters } from 'src/common/utils/timezone.util';

@Injectable()
export class StaffActivityReportsService {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  /* private buildDateFilters(
    column: any,
    startDate?: string,
    endDate?: string,
  ): SQL[] {
    const filters: SQL[] = [];
    if (startDate) filters.push(gte(column, new Date(startDate)));
    if (endDate) filters.push(lte(column, new Date(endDate + 'T23:59:59')));
    return filters;
  } */

  async getStaffOrderActivity(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const filters = [
      eq(schema.orders.appId, appId),
      ...buildWibDateFilters(schema.orders.createdAt, startDate, endDate),
    ];

    const rows = await this.db
      .select({
        teamMemberId: schema.orders.teamMemberId,
        teamMemberName: schema.teamMembers.name,
        totalOrders: count(schema.orders.id),
        totalAmount: sum(schema.orders.finalAmount),
      })
      .from(schema.orders)
      .leftJoin(
        schema.teamMembers,
        eq(schema.orders.teamMemberId, schema.teamMembers.id),
      )
      .where(and(...filters))
      .groupBy(schema.orders.teamMemberId, schema.teamMembers.name)
      .orderBy(desc(count(schema.orders.id)));

    return {
      message: 'Staff order activity retrieved.',
      data: rows.map((r) => ({
        teamMemberId: r.teamMemberId,
        teamMemberName: r.teamMemberName ?? 'Unassigned',
        totalOrders: Number(r.totalOrders),
        totalAmount: Number(r.totalAmount || 0),
      })),
    };
  }

  async getStaffTransactionActivity(
    appId: string,
    startDate?: string,
    endDate?: string,
  ) {
    const filters = [
      eq(schema.transactions.appId, appId),
      ...buildWibDateFilters(schema.transactions.createdAt, startDate, endDate),
    ];

    const rows = await this.db
      .select({
        teamMemberId: schema.transactions.teamMemberId,
        teamMemberName: schema.teamMembers.name,
        totalTransactions: count(schema.transactions.id),
      })
      .from(schema.transactions)
      .leftJoin(
        schema.teamMembers,
        eq(schema.transactions.teamMemberId, schema.teamMembers.id),
      )
      .where(and(...filters))
      .groupBy(schema.transactions.teamMemberId, schema.teamMembers.name)
      .orderBy(desc(count(schema.transactions.id)));

    return {
      message: 'Staff transaction activity retrieved.',
      data: rows.map((r) => ({
        teamMemberId: r.teamMemberId,
        teamMemberName: r.teamMemberName ?? 'Unassigned',
        totalTransactions: Number(r.totalTransactions),
      })),
    };
  }
}
