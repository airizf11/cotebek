// cotebek/src/reports/export/income.builder.ts
import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { alias } from 'drizzle-orm/pg-core';
import { and, asc, eq, isNull } from 'drizzle-orm';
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
export class IncomeBuilder implements SectionBuilder {
  key = 'income';

  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async build(ctx: BuildContext): Promise<ReportTable> {
    const { lang } = ctx;

    const txMember = alias(schema.teamMembers, 'tx_member');
    const txUser = alias(schema.users, 'tx_user');
    const orderMember = alias(schema.teamMembers, 'order_member');
    const orderUser = alias(schema.users, 'order_user');

    const data = await this.db
      .select({
        txNumber: schema.transactions.txNumber,
        paidDate: schema.transactions.createdAt,
        paidAmount: schema.transactions.amount,
        paymentMethod: schema.transactions.paymentMethod,
        orderNumber: schema.orders.orderNumber,
        orderDate: schema.orders.createdAt,
        totalAmount: schema.orders.totalAmount,
        discountAmount: schema.orders.discountAmount,
        finalAmount: schema.orders.finalAmount,
        customerName: schema.customers.name,
        txMemberName: txMember.name,
        txUserName: txUser.name,
        orderMemberName: orderMember.name,
        orderUserName: orderUser.name,
      })
      .from(schema.transactions)
      .leftJoin(
        schema.orders,
        and(
          eq(schema.transactions.referenceId, schema.orders.id),
          eq(schema.orders.appId, ctx.appId),
        ),
      )
      .leftJoin(
        schema.customers,
        eq(schema.orders.customerId, schema.customers.id),
      )
      .leftJoin(txMember, eq(schema.transactions.teamMemberId, txMember.id))
      .leftJoin(txUser, eq(schema.transactions.handledBy, txUser.id))
      .leftJoin(orderMember, eq(schema.orders.teamMemberId, orderMember.id))
      .leftJoin(orderUser, eq(schema.orders.handledBy, orderUser.id))
      .where(
        and(
          eq(schema.transactions.appId, ctx.appId),
          eq(schema.transactions.type, 'IN'),
          eq(schema.transactions.category, 'SALES'),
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
      const paid = Number(r.paidAmount || 0);
      const total = Number(r.finalAmount ?? paid);

      return {
        invoice: r.orderNumber ?? r.txNumber ?? '-',
        paymentDate: r.paidDate,
        entryDate: r.orderDate ?? r.paidDate,
        customer: r.customerName ?? t(lang, 'noName'),
        subTotal: Number(r.totalAmount ?? paid),
        discount: Number(r.discountAmount ?? 0),
        total,
        paidAmount: paid,
        receivedBy:
          r.txMemberName ??
          r.txUserName ??
          r.orderMemberName ??
          r.orderUserName ??
          '-',
        method: r.paymentMethod ?? '-',
        status: paid >= total ? t(lang, 'paid') : t(lang, 'unpaid'),
      };
    });

    return {
      meta: {
        title: t(lang, 'incomeTitle'),
        note: t(lang, 'incomeNote'),
        businessName: ctx.businessName,
        address: ctx.address,
        periodLabel: ctx.periodLabel,
        generatedAt: ctx.generatedAt,
      },
      columns: [
        { key: 'invoice', label: t(lang, 'invoice'), type: 'text', width: 18 },
        {
          key: 'paymentDate',
          label: t(lang, 'paymentDate'),
          type: 'date',
          width: 18,
        },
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
        {
          key: 'paidAmount',
          label: t(lang, 'paidAmount'),
          type: 'currency',
          width: 14,
        },
        {
          key: 'receivedBy',
          label: t(lang, 'receivedBy'),
          type: 'text',
          width: 16,
        },
        { key: 'method', label: t(lang, 'method'), type: 'text', width: 14 },
        {
          key: 'status',
          label: t(lang, 'paymentStatus'),
          type: 'text',
          width: 14,
        },
      ],
      rows,
      numbered: true,
      totals: { paidAmount: rows.reduce((acc, r) => acc + r.paidAmount, 0) },
    };
  }
}
