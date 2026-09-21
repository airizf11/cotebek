// cotebek/src/api-keys/api-keys.service.ts
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { and, eq } from 'drizzle-orm';
import { generateApiKey } from '../common/utils/api-key.util';
import { AuditService } from 'src/common/services/audit.service';
import { AUDIT_ACTIONS } from 'src/common/constants/enums.constant';

@Injectable()
export class ApiKeysService {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private auditService: AuditService,
  ) {}

  async create(
    appId: string,
    label: string,
    role?: string | null,
    actorUserId?: string | null,
    ipAddress?: string | null,
  ) {
    const { rawKey, keyHash, keyPrefix } = generateApiKey();

    const [row] = await this.db
      .insert(schema.apiKeys)
      // .values({ appId, label, keyHash, keyPrefix })
      .values({ appId, label, keyHash, keyPrefix, role: role ?? null })
      .returning({
        id: schema.apiKeys.id,
        label: schema.apiKeys.label,
        keyPrefix: schema.apiKeys.keyPrefix,
        role: schema.apiKeys.role,
        createdAt: schema.apiKeys.createdAt,
      });

    await this.auditService.log({
      appId,
      userId: actorUserId ?? null,
      action: AUDIT_ACTIONS.CREATE_API_KEY,
      entity: 'api_keys',
      entityId: row.id,
      after: { label, keyPrefix: row.keyPrefix },
      ipAddress: ipAddress ?? null,
    });

    return {
      message:
        'API key created. Save the raw key now — it will not be shown again.',
      data: { ...row, rawKey },
    };
  }

  async findAll(appId: string) {
    const rows = await this.db
      .select({
        id: schema.apiKeys.id,
        label: schema.apiKeys.label,
        keyPrefix: schema.apiKeys.keyPrefix,
        role: schema.apiKeys.role,
        isActive: schema.apiKeys.isActive,
        lastUsedAt: schema.apiKeys.lastUsedAt,
        revokedAt: schema.apiKeys.revokedAt,
        createdAt: schema.apiKeys.createdAt,
      })
      .from(schema.apiKeys)
      .where(eq(schema.apiKeys.appId, appId));
    return { message: 'API keys retrieved.', data: rows };
  }

  async revoke(
    appId: string,
    keyId: string,
    actorUserId?: string | null,
    ipAddress?: string | null,
  ) {
    const [row] = await this.db
      .update(schema.apiKeys)
      .set({ isActive: false, revokedAt: new Date() })
      .where(and(eq(schema.apiKeys.id, keyId), eq(schema.apiKeys.appId, appId)))
      .returning({ id: schema.apiKeys.id });

    if (!row) throw new NotFoundException('API key not found for this app.');

    await this.auditService.log({
      appId,
      userId: actorUserId ?? null,
      action: AUDIT_ACTIONS.REVOKE_API_KEY,
      entity: 'api_keys',
      entityId: keyId,
      after: { revoked: true },
      ipAddress: ipAddress ?? null,
    });

    return { message: 'API key revoked.' };
  }
}
