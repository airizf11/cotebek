// cotebek/src/common/services/audit.service.ts
import { forwardRef, Inject, Injectable, Logger } from '@nestjs/common';
import { DRIZZLE } from '../../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { AUDIT_ACTIONS, AuditAction } from '../constants/enums.constant';
// import { PaginationDto } from '../dto/pagination.dto';
import { paginate } from '../utils/paginate.util';
import { eq, desc, count, gte, lte, and } from 'drizzle-orm';
import { QueryAuditLogsDto } from '../dto/query-audit-logs.dto';
import { buildWibDateFilters } from '../utils/timezone.util';
// import { AppSettingsService } from 'src/app-settings/app-settings.service';
// import * as crypto from 'crypto';

/* const AGENT_WEBHOOK_ACTIONS = new Set<AuditAction>([
  AUDIT_ACTIONS.CREATE_ORDER,
  AUDIT_ACTIONS.UPDATE_ORDER_STATUS,
  AUDIT_ACTIONS.MARK_ORDER_PAID,
]); */

export interface AuditPayload {
  appId?: string | null;
  userId?: string | null;
  apiKeyId?: string | null;
  teamMemberId?: string | null;
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

@Injectable()
export class AuditService {
  // private readonly logger = new Logger(AuditService.name);
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    // @Inject(forwardRef(() => AppSettingsService))
    // private appSettingsService: AppSettingsService,
  ) {}

  async log(payload: AuditPayload): Promise<void> {
    await this.db.insert(schema.auditLogs).values({
      appId: payload.appId,
      apiKeyId: payload.apiKeyId ?? null,
      userId: payload.userId ?? null,
      teamMemberId: payload.teamMemberId ?? null,
      actorType: payload.userId
        ? 'HUMAN'
        : payload.apiKeyId
          ? 'SERVICE'
          : 'SYSTEM',
      action: payload.action,
      entity: payload.entity,
      entityId: payload.entityId ?? null,
      before: payload.before ?? null,
      after: payload.after ?? null,
      ipAddress: payload.ipAddress ?? null,
    });

    /* if (payload.appId && AGENT_WEBHOOK_ACTIONS.has(payload.action)) {
      this.pushAgentWebhook(payload.appId, payload).catch((err) =>
        this.logger.error('Agent webhook push failed', err),
      );
    } */
  }

  /* private async pushAgentWebhook(appId: string, payload: AuditPayload) {
    const url = await this.appSettingsService.getValue<string>(
      appId,
      'hermes_webhook_url',
      // null,
    );
    if (!url) return; // integrasi belum di-setup buat app ini

    const secret = await this.appSettingsService.getValue<string>(
      appId,
      'hermes_webhook_secret',
      // null,
    );

    const body = JSON.stringify({
      event_type: payload.action,
      entity: payload.entity,
      entityId: payload.entityId,
      before: payload.before,
      after: payload.after,
      timestamp: new Date().toISOString(),
    });

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (secret) {
      const hmac = crypto
        .createHmac('sha256', secret)
        .update(body)
        .digest('hex');
      headers['X-Hub-Signature-256'] = `sha256=${hmac}`;
    }

    const res = await fetch(url, { method: 'POST', headers, body });
    if (!res.ok) {
      this.logger.warn(`Agent webhook non-OK (${res.status}) for app ${appId}`);
    }
  } */

  async findAll(appId: string, query: QueryAuditLogsDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const filters = [eq(schema.auditLogs.appId, appId)];
    if (query.entity) filters.push(eq(schema.auditLogs.entity, query.entity));
    if (query.action)
      filters.push(eq(schema.auditLogs.action, query.action as any));

    if (query.entityId)
      filters.push(eq(schema.auditLogs.entityId, query.entityId));
    if (query.userId) filters.push(eq(schema.auditLogs.userId, query.userId));

    if (query.actorType)
      filters.push(eq(schema.auditLogs.actorType, query.actorType as any));

    // V1
    /* if (query.startDate) {
      filters.push(
        gte(
          schema.auditLogs.createdAt,
          new Date(`${query.startDate}T00:00:00+07:00`),
        ),
      );
    }

    if (query.endDate) {
      filters.push(
        lte(
          schema.auditLogs.createdAt,
          new Date(`${query.endDate}T23:59:59.999+07:00`),
        ),
      );
    } */

    // V2
    filters.push(
      ...buildWibDateFilters(
        schema.auditLogs.createdAt,
        query.startDate,
        query.endDate,
      ),
    );

    const [logs, totalResult] = await Promise.all([
      this.db
        .select({
          id: schema.auditLogs.id,
          actorType: schema.auditLogs.actorType,
          userId: schema.auditLogs.userId,
          userName: schema.users.name,
          userEmail: schema.users.email,
          apiKeyLabel: schema.apiKeys.label,
          action: schema.auditLogs.action,
          entity: schema.auditLogs.entity,
          entityId: schema.auditLogs.entityId,
          before: schema.auditLogs.before,
          after: schema.auditLogs.after,
          ipAddress: schema.auditLogs.ipAddress,
          createdAt: schema.auditLogs.createdAt,
        })
        .from(schema.auditLogs)
        .leftJoin(schema.users, eq(schema.auditLogs.userId, schema.users.id))
        .leftJoin(
          schema.apiKeys,
          eq(schema.auditLogs.apiKeyId, schema.apiKeys.id),
        )
        // .where(eq(schema.auditLogs.appId, appId))
        .where(and(...filters))
        .orderBy(desc(schema.auditLogs.createdAt))
        .limit(limit)
        .offset(query.offset),

      this.db
        .select({ total: count() })
        .from(schema.auditLogs)
        .where(and(...filters)),
    ]);

    return {
      message: 'Audit log successfully retrieved.',
      ...paginate(logs, Number(totalResult[0].total), page, limit),
    };
  }
}
