// cotebek/src/agent/agent-tools.service.ts
import { Injectable, Logger } from '@nestjs/common';
import {
  APP_ROLES,
  AUDIT_ACTIONS,
  TransactionCategory,
} from 'src/common/constants/enums.constant';
import { SETTINGS_KEYS } from 'src/common/constants/settings.constant';
import { AppSettingsService } from 'src/app-settings/app-settings.service';
import { OrdersReportsService } from 'src/reports/orders-reports.service';
import { TransactionsReportsService } from 'src/reports/transactions-reports.service';
import { NetProfitService } from 'src/reports/net-profit.service';
import { StaffActivityReportsService } from 'src/reports/staff-activity-reports.service';
import { OrderDurationReportsService } from 'src/reports/order-duration-reports.service';
import { CustomersService } from 'src/customers/customers.service';
import { OrdersService } from 'src/orders/orders.service';
import { TransactionsService } from 'src/transactions/transactions.service';
import { AuditService } from 'src/common/services/audit.service';
import { plainToInstance } from 'class-transformer';
import { QueryAuditLogsDto } from 'src/common/dto/query-audit-logs.dto';
import { QueryOrderDto } from 'src/orders/dto/query-order.dto';
import { GetTransactionsDto } from 'src/transactions/dto/get-transactions.dto';
import { HIDDEN_KEYS, stripHidden as strip } from './redact.util';

type Args = { startDate?: string; endDate?: string; [key: string]: any };

interface AgentTool {
  name: string;
  description: string;
  // params: 'range' | 'none';
  params: 'range' | 'none' | 'custom';
  schema?: Record<string, unknown>; // JSON schema when params is 'custom'
  roles: string[]; // mirrors @Roles on the controller
  needsOrders?: boolean; // hidden for PERSONAL tenants (no orders)
  // run: (appId: string, a: Args) => Promise<unknown>;
  validate?: (a: Args) => string | null;
  hideKeys?: string[]; // extra fields removed from this tool's result
  shape?: (result: unknown) => unknown; // reshape the raw result before redaction
  run: (appId: string, a: Args, role: string) => Promise<unknown>;
}

const MAX_RESULT_CHARS = 6000;

/* const HIDDEN_KEYS = new Set([
  'phone',
  'email',
  'addressDetail',
  'village',
  'district',
  'postalCode',
  'trackingToken',
  'key',
  'keyHash',
  'ipAddress',
]); */

const RANGE_SCHEMA = {
  type: 'object',
  properties: {
    startDate: {
      type: 'string',
      description: 'Start of the period, format YYYY-MM-DD',
    },
    endDate: {
      type: 'string',
      description: 'End of the period, format YYYY-MM-DD',
    },
  },
  required: ['startDate', 'endDate'],
};

const ORDER_STATUSES = [
  'PENDING',
  'RECEIVED',
  'IN_PROCESS',
  'READY',
  'DONE',
  'CANCELLED',
];
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAGE_PROPS = {
  page: { type: 'integer', description: 'Page number, starts at 1' },
  limit: { type: 'integer', description: 'Rows per page, default 10, max 20' },
};

const clampPage = (v: unknown) => Math.max(Math.floor(Number(v)) || 1, 1);
const clampLimit = (v: unknown) =>
  Math.min(Math.max(Math.floor(Number(v)) || 10, 1), 20);
const compact = (o: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(o).filter(
      ([, v]) => v !== undefined && v !== null && v !== '',
    ),
  );
const oneOf = (v: unknown, allowed: string[], name: string): string | null =>
  v === undefined || v === null || allowed.includes(String(v))
    ? null
    : `${name} must be one of: ${allowed.join(', ')}.`;
const needId = (a: Args): string | null =>
  UUID_RE.test(String(a.id ?? ''))
    ? null
    : 'id must be a UUID taken from a previous list result.';
const idSchema = (what: string) => ({
  type: 'object',
  properties: {
    id: {
      type: 'string',
      description: `${what} id (UUID) from a previous list result`,
    },
  },
  required: ['id'],
});

/* function strip(v: unknown, hidden: Set<string>): unknown {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map((x) => strip(x, hidden));
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .filter(([k]) => !hidden.has(k))
        .map(([k, x]) => [k, strip(x, hidden)]),
    );
  }
  return v;
} */

const capJson = (v: unknown, max = 500): unknown => {
  const s = JSON.stringify(v);
  return s && s.length > max ? `${s.slice(0, max)}…` : v;
};

function auditChanges(before: unknown, after: unknown): unknown {
  const b =
    before && typeof before === 'object'
      ? (before as Record<string, unknown>)
      : null;
  const a =
    after && typeof after === 'object'
      ? (after as Record<string, unknown>)
      : null;
  if (b && a) {
    const out: Record<string, unknown> = {};
    for (const k of new Set([...Object.keys(b), ...Object.keys(a)])) {
      if (JSON.stringify(b[k]) !== JSON.stringify(a[k])) {
        out[k] = { from: b[k], to: a[k] };
      }
    }
    return out; // updates: only the fields that changed
  }
  return a ?? b; // create or delete: the whole record
}

function summarizeAudit(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(summarizeAudit);
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const o = v as Record<string, unknown>;
    if ('before' in o || 'after' in o) {
      const { before, after, ...rest } = o;
      return { ...rest, changes: capJson(auditChanges(before, after)) };
    }
    return Object.fromEntries(
      Object.entries(o).map(([k, x]) => [k, summarizeAudit(x)]),
    );
  }
  return v;
}

@Injectable()
export class AgentToolsService {
  private readonly logger = new Logger(AgentToolsService.name);
  private readonly tools: AgentTool[];

  constructor(
    private appSettings: AppSettingsService,
    private orders: OrdersReportsService,
    private transactions: TransactionsReportsService,
    private netProfit: NetProfitService,
    private staffActivity: StaffActivityReportsService,
    private orderDuration: OrderDurationReportsService,
    private customers: CustomersService,
    private ordersService: OrdersService,
    private transactionsService: TransactionsService,
    private auditService: AuditService,
  ) {
    this.tools = this.buildTools();
  }

  private buildTools(): AgentTool[] {
    const OWNER_UP = [APP_ROLES.DEV, APP_ROLES.OWNER, APP_ROLES.ADMIN];
    const ALL = [...OWNER_UP, APP_ROLES.STAFF];
    const o = this.orders;
    const t = this.transactions;
    const n = this.netProfit;

    return [
      {
        name: 'get_overview',
        description:
          'Snapshot of TODAY: orders today, active orders, unpaid. Revenue fields here count PAID orders only, so they can differ from get_sales_summary. No date range. Use for current-state questions, not for a specific period.',
        params: 'none',
        roles: ALL,
        needsOrders: true,
        run: (id) => o.getOverview(id),
      },
      {
        name: 'get_status_breakdown',
        description: 'Current number of orders per status.',
        params: 'none',
        roles: ALL,
        needsOrders: true,
        run: (id) => o.getStatusBreakdown(id),
      },
      {
        name: 'get_staff_dashboard',
        description:
          'Staff operations summary over the last few days (status and payment breakdown). Not per individual staff member.',
        params: 'none',
        roles: ALL,
        needsOrders: true,
        run: (id) => o.getStaffDashboard(id),
      },
      {
        name: 'get_sales_summary',
        description:
          'Revenue, COGS, gross profit and total orders for a DATE RANGE. Counts all non-cancelled orders by order date, paid or not (same basis as the Sales sheet of the Excel report).',
        params: 'range',
        roles: OWNER_UP,
        needsOrders: true,
        run: (id, a) => o.getSummary(id, a.startDate, a.endDate),
      },
      {
        name: 'get_net_profit',
        description:
          // 'Net profit for a DATE RANGE: gross profit minus operating expense minus depreciation.',
          'Net profit for a DATE RANGE: gross profit minus operating expense minus depreciation. Same basis as the Profit and Loss sheet of the Excel report. Operating expense excludes stock purchases, asset purchases, owner withdrawals and refunds.',
        params: 'range',
        roles: OWNER_UP,
        needsOrders: true,
        run: (id, a) => n.getNetProfit(id, a.startDate, a.endDate),
      },
      {
        name: 'get_sales_trend',
        description: 'Daily sales trend for a date range.',
        params: 'range',
        roles: ALL,
        needsOrders: true,
        run: (id, a) => o.getSalesTrend(id, a.startDate, a.endDate),
      },
      {
        name: 'get_top_items',
        description: 'Best-selling items or services for a date range.',
        params: 'range',
        roles: ALL,
        needsOrders: true,
        run: (id, a) => o.getTopItems(id, a.startDate, a.endDate),
      },
      {
        name: 'get_top_customers',
        // description: 'Highest-spending customers for a date range.',
        description:
          'Highest-spending customers for a date range. Counts PAID orders only.',
        params: 'range',
        roles: OWNER_UP,
        needsOrders: true,
        run: (id, a) => o.getTopCustomers(id, a.startDate, a.endDate),
      },
      {
        name: 'get_order_payment_methods',
        description:
          // 'Order payments grouped by payment method for a date range.',
          'Number of money-in transactions per payment method (counts only). For amounts or money out, use get_transaction_payment_methods.',
        params: 'range',
        roles: ALL,
        needsOrders: true,
        run: (id, a) => o.getPaymentMethods(id, a.startDate, a.endDate),
      },
      {
        name: 'get_promo_budget',
        description: 'Promo and discount spending for a date range.',
        params: 'range',
        roles: OWNER_UP,
        needsOrders: true,
        run: (id, a) => o.getPromoBudget(id, a.startDate, a.endDate),
      },
      {
        name: 'get_order_duration_anomalies',
        description:
          'Orders whose processing duration deviates from normal for a date range. This is an ESTIMATION, not a hard fact.',
        params: 'range',
        roles: OWNER_UP,
        needsOrders: true,
        run: (id, a) =>
          this.orderDuration.getDurationAnomalies(id, a.startDate, a.endDate),
      },
      {
        name: 'get_staff_activity',
        description:
          'Activity per staff member (orders and transactions handled) for a date range.',
        params: 'range',
        roles: OWNER_UP,
        run: async (id, a) => {
          const [orders, transactions] = await Promise.all([
            this.staffActivity.getStaffOrderActivity(
              id,
              a.startDate,
              a.endDate,
            ),
            this.staffActivity.getStaffTransactionActivity(
              id,
              a.startDate,
              a.endDate,
            ),
          ]);
          return { orders: orders.data, transactions: transactions.data };
        },
      },
      {
        name: 'get_expense_summary',
        // description: 'Total expenses for a date range.',
        description:
          'Total OPERATING expenses for a date range. Excludes stock purchases, asset purchases, owner withdrawals and refunds.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => t.getExpenseSummary(id, a.startDate, a.endDate),
      },
      {
        name: 'get_expense_by_category',
        // description: 'Expenses grouped by category for a date range.',
        description:
          'Operating expenses grouped by category for a date range. Excludes stock purchases, asset purchases, owner withdrawals and refunds.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => t.getExpenseByCategory(id, a.startDate, a.endDate),
      },
      {
        name: 'get_income_by_category',
        description: 'Income grouped by category for a date range.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => t.getIncomeByCategory(id, a.startDate, a.endDate),
      },
      {
        name: 'get_transaction_payment_methods',
        description: 'Transactions grouped by payment method for a date range.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => t.getPaymentMethodBreakdown(id, a.startDate, a.endDate),
      },
      {
        name: 'get_cash_flow_trend',
        description:
          'Daily cash flow trend (money in and out) for a date range.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => t.getCashFlowTrend(id, a.startDate, a.endDate),
      },
      {
        name: 'get_transaction_detail',
        description:
          'Detailed transaction list for a date range. Can be large, so prefer a short range.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => t.getTransactionDetail(id, a.startDate, a.endDate),
      },
      {
        name: 'get_adjustments',
        description: 'Manual adjustment transactions for a date range.',
        params: 'range',
        roles: ALL,
        run: (id, a) => t.getAdjustments(id, a.startDate, a.endDate),
      },
      {
        name: 'get_depreciation_detail',
        description: 'Asset depreciation breakdown for a date range.',
        params: 'range',
        roles: OWNER_UP,
        run: (id, a) => n.getDepreciationBreakdown(id, a.startDate, a.endDate),
      },
      {
        name: 'get_customer_demographics',
        description: 'Aggregate customer demographics. No date range.',
        params: 'none',
        roles: OWNER_UP,
        run: (id) => this.customers.getDemographics(id),
      },
      {
        name: 'list_orders',
        description:
          'List orders, newest first. All filters are optional. Use report tools for totals instead of counting rows.',
        params: 'custom',
        schema: {
          type: 'object',
          properties: {
            search: {
              type: 'string',
              description: 'Order number or customer name',
            },
            status: { type: 'string', enum: ORDER_STATUSES },
            paymentStatus: { type: 'string', enum: ['PAID', 'UNPAID'] },
            startDate: {
              type: 'string',
              description: 'YYYY-MM-DD, use together with endDate',
            },
            endDate: {
              type: 'string',
              description: 'YYYY-MM-DD, use together with startDate',
            },
            ...PAGE_PROPS,
          },
        },
        roles: ALL,
        needsOrders: true,
        validate: (a) =>
          oneOf(a.status, ORDER_STATUSES, 'status') ??
          oneOf(a.paymentStatus, ['PAID', 'UNPAID'], 'paymentStatus'),
        run: (id, a) =>
          this.ordersService.findAll(
            id,
            plainToInstance(
              QueryOrderDto,
              compact({
                search: a.search,
                status: a.status,
                paymentStatus: a.paymentStatus,
                startDate: a.startDate,
                endDate: a.endDate,
                page: clampPage(a.page),
                limit: clampLimit(a.limit),
              }),
            ),
          ),
      },
      {
        name: 'get_active_orders',
        description: 'All orders that are not DONE yet, sorted by due date.',
        params: 'none',
        roles: ALL,
        needsOrders: true,
        run: (id) => this.ordersService.getActiveOrders(id),
      },
      {
        name: 'get_order_detail',
        description: 'Full detail of one order, including its items.',
        params: 'custom',
        schema: idSchema('Order'),
        roles: ALL,
        needsOrders: true,
        validate: needId,
        run: (id, a) => this.ordersService.findOne(id, a.id),
      },
      {
        name: 'get_order_timeline',
        description: 'Status transition history of one order, with timestamps.',
        params: 'custom',
        schema: idSchema('Order'),
        roles: ALL,
        needsOrders: true,
        validate: needId,
        run: (id, a) => this.ordersService.getStatusTimeline(id, a.id),
      },
      {
        name: 'list_transactions',
        description:
          'List cash-flow transactions (money in and out), newest first. All filters are optional. Use report tools for totals instead of adding rows up.',
        params: 'custom',
        schema: {
          type: 'object',
          properties: {
            startDate: {
              type: 'string',
              description: 'YYYY-MM-DD, use together with endDate',
            },
            endDate: {
              type: 'string',
              description: 'YYYY-MM-DD, use together with startDate',
            },
            type: { type: 'string', enum: ['IN', 'OUT'] },
            category: {
              type: 'string',
              enum: Object.values(TransactionCategory),
            },
            search: { type: 'string', description: 'Free-text search' },
            ...PAGE_PROPS,
          },
        },
        roles: OWNER_UP,
        validate: (a) =>
          oneOf(a.type, ['IN', 'OUT'], 'type') ??
          oneOf(
            a.category,
            Object.values(TransactionCategory) as string[],
            'category',
          ),
        run: (id, a, role) =>
          this.transactionsService.findAll(
            id,
            plainToInstance(
              GetTransactionsDto,
              compact({
                startDate: a.startDate,
                endDate: a.endDate,
                type: a.type,
                category: a.category,
                search: a.search,
                page: clampPage(a.page),
                limit: clampLimit(a.limit),
              }),
            ),
            a.startDate,
            a.endDate,
            a.type,
            a.category,
            a.search,
            undefined,
            role,
          ),
      },
      {
        name: 'get_transaction',
        description: 'Detail of one transaction.',
        params: 'custom',
        schema: idSchema('Transaction'),
        roles: OWNER_UP,
        validate: needId,
        run: (id, a) => this.transactionsService.findOne(id, a.id),
      },
      {
        name: 'list_audit_logs',
        description:
          'Audit trail of who did what and when (create, update, delete actions). All filters are optional. Each row has a compact "changes" field: for updates only the fields that changed (from/to), for create or delete the record itself.',
        params: 'custom',
        schema: {
          type: 'object',
          properties: {
            entity: {
              type: 'string',
              description:
                'Entity name as recorded in the audit log, usually the table name (e.g. orders, transactions)',
            },
            action: {
              type: 'string',
              description:
                'Audit action, e.g. DELETE_TRANSACTION, UPDATE_ORDER_STATUS, UPDATE_APP_SETTINGS',
            },
            startDate: {
              type: 'string',
              description: 'YYYY-MM-DD, use together with endDate',
            },
            endDate: {
              type: 'string',
              description: 'YYYY-MM-DD, use together with startDate',
            },
            ...PAGE_PROPS,
          },
        },
        roles: OWNER_UP,
        // hideKeys: ['before', 'after'],
        shape: summarizeAudit,
        validate: (a) =>
          oneOf(a.action, Object.values(AUDIT_ACTIONS) as string[], 'action'),
        run: (id, a) =>
          this.auditService.findAll(
            id,
            plainToInstance(
              QueryAuditLogsDto,
              compact({
                entity: a.entity,
                action: a.action,
                startDate: a.startDate,
                endDate: a.endDate,
                page: clampPage(a.page),
                limit: clampLimit(a.limit),
              }),
            ),
          ),
      },
      {
        name: 'report_missing_data',
        description:
          'Call this when no tool can answer the question or the needed data is not available. Pass the question (short) and what is missing. After calling it, tell the user the question cannot be answered yet.',
        params: 'custom',
        schema: {
          type: 'object',
          properties: {
            question: {
              type: 'string',
              description: 'The user question, shortened',
            },
            missing: {
              type: 'string',
              description: 'What data or tool would be needed',
            },
          },
          required: ['question', 'missing'],
        },
        roles: ALL,
        run: async (id, a, role) => {
          this.gap({
            kind: 'model_reported',
            app: id,
            role,
            question: String(a.question ?? '').slice(0, 200),
            missing: String(a.missing ?? '').slice(0, 200),
          });
          return { recorded: true };
        },
      },
    ];
  }

  /** one greppable line per thing the assistant could not do */
  gap(entry: Record<string, unknown>): void {
    this.logger.warn(`GAP ${JSON.stringify(entry)}`);
  }

  private async allowed(appId: string, role: string): Promise<AgentTool[]> {
    const type = await this.appSettings.getValue<string>(
      appId,
      SETTINGS_KEYS.BUSINESS_TYPE,
    );
    const personal = String(type ?? '').toUpperCase() === 'PERSONAL';
    return this.tools.filter(
      (t) => t.roles.includes(role) && !(personal && t.needsOrders),
    );
  }

  /** tool definitions in OpenAI function-calling format */
  async getTools(appId: string, role: string) {
    return (await this.allowed(appId, role)).map((t) => ({
      type: 'function' as const,
      function: {
        name: t.name,
        description: t.description,
        parameters:
          t.params === 'range'
            ? RANGE_SCHEMA
            : t.params === 'custom'
              ? t.schema
              : { type: 'object', properties: {} },
      },
    }));
  }

  /** always returns a string; errors come back as {"error": "..."} so the model can retry */
  async execute(
    appId: string,
    role: string,
    name: string,
    rawArgs: unknown,
  ): Promise<string> {
    const tool = (await this.allowed(appId, role)).find((t) => t.name === name);
    if (!tool) {
      this.gap({
        kind: 'tool_error',
        app: appId,
        tool: name,
        error: 'unknown or unavailable tool',
      });
      return JSON.stringify({ error: `Unknown or unavailable tool: ${name}` });
    }
    const args = (
      rawArgs && typeof rawArgs === 'object' ? rawArgs : {}
    ) as Args;

    // V1
    /* if (tool.params === 'range') {
      const err = this.validateRange(args);
      if (err) return JSON.stringify({ error: err });
    } */

    // V2
    const problem =
      tool.validate?.(args) ??
      (tool.params === 'range' || args.startDate || args.endDate
        ? this.validateRange(args)
        : null);
    // if (problem) return JSON.stringify({ error: problem });
    if (problem) {
      this.gap({ kind: 'tool_error', app: appId, tool: name, error: problem });
      return JSON.stringify({ error: problem });
    }

    try {
      const hidden = new Set([...HIDDEN_KEYS, ...(tool.hideKeys ?? [])]);

      // V1
      /* const text = JSON.stringify(
        strip(await tool.run(appId, args, role), hidden),
      ); */

      // V2
      const raw = await tool.run(appId, args, role);
      const text = JSON.stringify(
        strip(tool.shape ? tool.shape(raw) : raw, hidden),
      );

      return text.length > MAX_RESULT_CHARS
        ? `${text.slice(0, MAX_RESULT_CHARS)} ...[truncated, use a shorter date range]`
        : text;
    } catch (err) {
      /* return JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }); */

      const message = err instanceof Error ? err.message : String(err);
      this.gap({ kind: 'tool_error', app: appId, tool: name, error: message });
      return JSON.stringify({ error: message });
    }
  }

  private validateRange(a: Args): string | null {
    const ok = (s?: string) =>
      !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
    if (!ok(a.startDate) || !ok(a.endDate)) {
      return 'startDate and endDate are required, format YYYY-MM-DD.';
    }
    const days =
      (Date.parse(a.endDate!) - Date.parse(a.startDate!)) / 86_400_000;
    if (days < 0) return 'startDate must not be after endDate.';
    if (days > 366) return 'Date range is too long (max 366 days).';
    return null;
  }
}
