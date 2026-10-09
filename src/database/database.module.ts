// cotebek/src/database/database.module.ts
import { Global, Logger, Module } from '@nestjs/common';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// Bikin provider yang bisa disuntik (injected) ke service manapun
export const DRIZZLE = Symbol('drizzle-connection');

@Global() // Kasih @Global() biar module ini otomatis bisa diakses di semua tempat
@Module({
  providers: [
    {
      provide: DRIZZLE,
      useFactory: async () => {
        const logger = new Logger('Database');
        const pool = new Pool({
          connectionString: process.env.DATABASE_URL,
          connectionTimeoutMillis: 10_000,
        });

        // Without this listener, an error on an idle connection
        // (e.g. Postgres restarting) crashes the whole process.
        pool.on('error', (err) => {
          logger.error(`Idle database client error: ${err.message}`);
        });

        return drizzle(pool, { schema });
      },
    },
  ],
  exports: [DRIZZLE], // Export supaya bisa dipakai di module lain
})
export class DatabaseModule {}
