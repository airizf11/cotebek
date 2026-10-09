// cotebek/src/common/guards/roles.guard.ts
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { APP_ROLES, AppRole } from '../constants/enums.constant';
import { DRIZZLE } from '../../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../database/schema';
import { and, eq } from 'drizzle-orm';
import { JOIN_STATUS } from '../constants/enums.constant';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<AppRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Tidak ada @Roles() → skip guard sepenuhnya
    if (!requiredRoles || requiredRoles.length === 0) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const appInfo = request.appInfo;
    const apiKeyRole = request.apiKeyInfo?.role as AppRole | undefined;

    // V1
    // Ada @Roles() tapi tidak ada appInfo → endpoint ini tidak butuh
    // role-based check via userApps (contoh: /apps/* yang verify lewat service)
    // if (!appInfo?.id) return true;

    // V2
    if (!appInfo?.id) {
      throw new ForbiddenException(
        'This action requires an active app context.',
      );
    }

    // Agent key (mis. Hermes): role nempel di key itu sendiri, gak butuh user/session.
    // Hard-block: cuma GET, dan cuma ke endpoint yang minimal STAFF udah bisa baca.
    if (apiKeyRole === APP_ROLES.AGENT) {
      if (request.method !== 'GET') {
        throw new ForbiddenException('This agent key is read-only.');
      }
      const readableByAgent =
        requiredRoles.includes(APP_ROLES.STAFF) ||
        requiredRoles.includes(APP_ROLES.ADMIN);
      if (!readableByAgent) {
        throw new ForbiddenException(
          `Access denied. Required role: ${requiredRoles.join(' or ')}.`,
        );
      }
      return true;
    }

    /* if (apiKeyRole === APP_ROLES.WORKER) {
      // misal: worker cuma boleh nulis ke 1-2 endpoint spesifik (bukan baca luas
      // kayak agent) -- logic-nya beda total, define sesuai kebutuhan aslinya nanti.
    } */

    // Ada @Roles() dan ada appInfo → user wajib login
    if (!user?.id) {
      throw new ForbiddenException('Authentication required for this action.');
    }

    // Cek membership & role user di app ini
    const membership = await this.db
      .select({ role: schema.userApps.role })
      .from(schema.userApps)
      .where(
        and(
          eq(schema.userApps.userId, user.id),
          eq(schema.userApps.appId, appInfo.id),
          eq(schema.userApps.status, JOIN_STATUS.ACTIVE), // ← pastikan sudah ACTIVE
        ),
      )
      .limit(1);

    if (!membership[0]) {
      throw new ForbiddenException('You are not an active member of this app.');
    }

    const userRole = membership[0].role as AppRole;

    if (!requiredRoles.includes(userRole)) {
      throw new ForbiddenException(
        `Access denied. Required role: ${requiredRoles.join(' or ')}.`,
      );
    }

    // Inject role ke request.user supaya bisa dipakai downstream
    request.user.role = userRole;

    return true;
  }
}
