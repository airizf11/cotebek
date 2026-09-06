// cotebek/src/auth/api-key/api-key.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DRIZZLE } from '../../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { eq } from 'drizzle-orm'; // Untuk fungsi sama dengan (WHERE ... = ...)
import { hashApiKey } from 'src/common/utils/api-key.util';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Tangkap request yang masuk
    const request = context.switchToHttp().getRequest();

    // 2. Ambil header bernama 'x-api-key'
    // V1
    // const apiKey = request.headers['x-api-key'];

    // V2
    const rawKey = request.headers['x-api-key'];

    if (!rawKey) {
      throw new UnauthorizedException(
        'Rejected. API Key not found in headers.',
      );
    }

    // 3. Cari di database, ada gak apiKey ini?
    const keyHash = hashApiKey(rawKey);

    const found = await this.db
      .select({
        keyId: schema.apiKeys.id,
        keyLabel: schema.apiKeys.label,
        keyActive: schema.apiKeys.isActive,
        keyRevokedAt: schema.apiKeys.revokedAt,
        app: schema.apps,
      })
      .from(schema.apiKeys)
      .innerJoin(schema.apps, eq(schema.apiKeys.appId, schema.apps.id))
      .where(eq(schema.apiKeys.keyHash, keyHash))
      .limit(1);

    const row = found[0];

    // 4. Kalau gak ketemu atau statusnya non-aktif, tolak!
    if (!row || !row.keyActive || row.keyRevokedAt || !row.app.isActive) {
      throw new UnauthorizedException(
        'Rejected. Invalid API Key or app is inactive.',
      );
    }

    // 5. INI MAGISNYA: Kalau lolos, kita tempelkan data usahanya ke objek request
    // Biar nanti di Controller kita tahu transaksi ini milik usaha yang mana
    // V1
    // request.appInfo = app;

    // V2
    // fire-and-forget, jangan await biar gak nambah latency tiap request
    this.db
      .update(schema.apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(schema.apiKeys.id, row.keyId))
      .catch(() => undefined);

    request.appInfo = row.app;
    request.apiKeyInfo = { id: row.keyId, label: row.keyLabel };

    return true; // Silakan masuk!
  }
}
