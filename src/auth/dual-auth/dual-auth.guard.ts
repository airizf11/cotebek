// cotebek/src/auth/dual-auth/dual-auth.guard.ts
import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DRIZZLE } from '../../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { eq } from 'drizzle-orm';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from 'src/common/decorators/public.decorator';
import { hashApiKey } from 'src/common/utils/api-key.util';

@Injectable()
export class DualAuthGuard implements CanActivate {
  constructor(
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
    private jwtService: JwtService,
    private config: ConfigService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();

    // --- Step 1: Validate API Key (required) ---
    // V1
    // const apiKey = request.headers['x-api-key'];
    // if (!apiKey) throw new UnauthorizedException('API Key not found.');

    // V2
    const rawKey = request.headers['x-api-key'];
    if (!rawKey) throw new UnauthorizedException('API Key not found.');

    const keyHash = hashApiKey(rawKey);

    const found = await this.db
      .select({
        keyId: schema.apiKeys.id,
        keyLabel: schema.apiKeys.label,
        keyActive: schema.apiKeys.isActive,
        keyRevokedAt: schema.apiKeys.revokedAt,
        keyRole: schema.apiKeys.role,
        app: schema.apps,
      })
      .from(schema.apiKeys)
      .innerJoin(schema.apps, eq(schema.apiKeys.appId, schema.apps.id))
      .where(eq(schema.apiKeys.keyHash, keyHash))
      .limit(1);

    const row = found[0];

    if (!row || !row.keyActive || row.keyRevokedAt || !row.app.isActive) {
      throw new UnauthorizedException('Invalid or inactive API Key.');
    }

    // V1
    // request.appInfo = foundApp[0];

    // V2
    this.db
      .update(schema.apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(schema.apiKeys.id, row.keyId))
      .catch(() => undefined);

    request.appInfo = row.app;
    // request.apiKeyInfo = { id: row.keyId, label: row.keyLabel };
    request.apiKeyInfo = {
      id: row.keyId,
      label: row.keyLabel,
      role: row.keyRole,
    };

    // --- Step 2: Validate JWT (optional) ---
    const authHeader = request.headers['authorization'];
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const payload = this.jwtService.verify(token, {
          secret: this.config.get<string>('JWT_SECRET'),
        });
        request.user = { id: payload.sub, email: payload.email };
      } catch {
        // JWT invalid/expired — tidak throw, cukup null
        request.user = null;
      }
    } else {
      request.user = null;
    }

    return true;
  }
}
