// cotebek/scripts/backfill-api-keys.ts
import dotenv from 'dotenv';

dotenv.config({ path: '.env' });

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { eq } from 'drizzle-orm';
import * as schema from '../src/database/schema';
import { hashApiKey, generateJoinCode } from '../src/common/utils/api-key.util';

async function main() {
  console.log('DATABASE_URL:', process.env.DATABASE_URL);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema });

  const apps = await db.select().from(schema.apps);

  let keysBackfilled = 0;
  let joinCodesBackfilled = 0;

  for (const app of apps) {
    // 1. Migrasi apiKey lama (kalau ada) ke tabel api_keys, hashed
    if (app.apiKey) {
      /* await db.insert(schema.apiKeys).values({
        appId: app.id,
        label: 'legacy-migrated',
        keyHash: hashApiKey(app.apiKey),
        keyPrefix: app.apiKey.slice(0, 12),
        isActive: true,
      });
      keysBackfilled++; */

      const result = await db
        .insert(schema.apiKeys)
        .values({
          appId: app.id,
          label: 'legacy-migrated',
          keyHash: hashApiKey(app.apiKey),
          keyPrefix: app.apiKey.slice(0, 12),
          isActive: true,
        })
        .onConflictDoNothing({ target: schema.apiKeys.keyHash })
        .returning({ id: schema.apiKeys.id });

      if (result.length > 0) {
        keysBackfilled++;
      }
    }

    // 2. Generate joinCode kalau belum ada (unique, retry kalau tabrakan)
    if (!app.joinCode) {
      let code = generateJoinCode();
      let attempts = 0;
      let isUpdated = false;
      while (attempts < 5) {
        try {
          const [updated] = await db
            .update(schema.apps)
            .set({ joinCode: code })
            .where(eq(schema.apps.id, app.id))
            .returning({ id: schema.apps.id });
          if (updated) {
            isUpdated = true;
            break;
          }
        } catch (err: any) {
          if (err.code === '23505') {
            code = generateJoinCode();
            attempts++;
            continue;
          }
          throw err;
        }
      }
      if (isUpdated) {
        joinCodesBackfilled++;
      }
    }
  }

  console.log(
    `Done. ${keysBackfilled} legacy API key(s) migrated, ${joinCodesBackfilled} join code(s) generated. Total apps: ${apps.length}.`,
  );
  await pool.end();
}

main().catch((err) => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
