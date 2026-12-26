import { createApp } from './app.js';
import { env } from './config/env.js';
import { getDb } from './config/db.js';
import { seedDatabase } from './db/seed.js';

async function start() {
  const db = getDb();
  await seedDatabase(db);
  console.log(
    `[DATACORE] Database ready (${db.isInMemory ? 'pg-mem in-memory PostgreSQL mode — set DATABASE_URL for Supabase/PostgreSQL' : 'External PostgreSQL'})`
  );

  const app = createApp();
  app.listen(env.PORT, () => {
    console.log(`[DATACORE] API Server listening on http://localhost:${env.PORT}`);
  });
}

start().catch((err) => {
  console.error('[DATACORE] Failed to start server:', err);
  process.exit(1);
});
