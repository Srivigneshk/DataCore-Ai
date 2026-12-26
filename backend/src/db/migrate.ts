import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, type DbClient } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations(dbClient?: DbClient): Promise<void> {
  const db = dbClient ?? getDb();
  const schemaPath = path.resolve(__dirname, '../../sql/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  await db.execRaw(schemaSql);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  runMigrations()
    .then(() => {
      console.log('[DATACORE] Database migrations applied successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('[DATACORE] Migration failed:', err);
      process.exit(1);
    });
}
