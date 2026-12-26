import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import { newDb, type IMemoryDb } from 'pg-mem';
import { env } from './env.js';

export interface DbClient {
  query<T extends QueryResultRow = any>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
  execRaw(sql: string): Promise<void>;
  isInMemory: boolean;
  close(): Promise<void>;
}

let activeClient: DbClient | null = null;
let memInstance: IMemoryDb | null = null;

export function createDbClient(forceInMemory = false): DbClient {
  const usePostgres = !forceInMemory && Boolean(env.DATABASE_URL && env.DATABASE_URL.trim().length > 0);

  if (usePostgres) {
    const pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
    });

    return {
      isInMemory: false,
      query: <T extends QueryResultRow = any>(text: string, params?: unknown[]) => pool.query<T>(text, params),
      execRaw: async (sql: string) => {
        await pool.query(sql);
      },
      close: async () => {
        await pool.end();
      },
    };
  }

  memInstance = newDb({ autoCreateForeignKeyIndices: true });
  const pgMem = memInstance.adapters.createPg();
  const pool = new pgMem.Pool() as unknown as Pool;

  return {
    isInMemory: true,
    query: <T extends QueryResultRow = any>(text: string, params?: unknown[]) => pool.query<T>(text, params),
    execRaw: async (sql: string) => {
      memInstance!.public.none(sql);
    },
    close: async () => {
      await pool.end();
    },
  };
}

export function getDb(forceInMemory = false): DbClient {
  if (!activeClient) {
    activeClient = createDbClient(forceInMemory);
  }
  return activeClient;
}

export function resetDbForTests(): DbClient {
  activeClient = createDbClient(true);
  return activeClient;
}
