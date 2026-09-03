// cotebek/src/health/health.controller.ts
import { Controller, Get, Inject } from '@nestjs/common';
import { DRIZZLE } from '../database/database.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../database/schema';
import { sql } from 'drizzle-orm';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(@Inject(DRIZZLE) private db: NodePgDatabase<typeof schema>) {}

  @Get()
  async check() {
    let dbOk = false;
    try {
      await this.db.execute(sql`SELECT 1`);
      dbOk = true;
    } catch {
      dbOk = false;
    }

    return {
      message: dbOk ? 'System healthy.' : 'System degraded.',
      data: {
        api: 'ok',
        db: dbOk ? 'ok' : 'down',
        timestamp: new Date().toISOString(),
      },
    };
  }
}
