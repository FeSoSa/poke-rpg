import * as SQLite from 'expo-sqlite';

const DB_NAME = 'pokeapi_cache.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await db.execAsync(
        `CREATE TABLE IF NOT EXISTS api_cache (
           url TEXT PRIMARY KEY NOT NULL,
           body TEXT NOT NULL,
           fetched_at INTEGER NOT NULL,
           ttl_ms INTEGER NOT NULL
         );`
      );
      return db;
    });
  }
  return dbPromise;
}

export interface CacheRow {
  url: string;
  body: string;
  fetched_at: number;
  ttl_ms: number;
}

// ttlMs === -1 means "never expires".
export const TTL_STATIC = 30 * 24 * 60 * 60 * 1000;
export const TTL_NEVER = -1;

export async function getCacheEntry(url: string): Promise<CacheRow | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<CacheRow>('SELECT * FROM api_cache WHERE url = ?', [url]);
  return row ?? null;
}

export function isFresh(row: CacheRow): boolean {
  if (row.ttl_ms === TTL_NEVER) return true;
  return Date.now() - row.fetched_at < row.ttl_ms;
}

export async function setCacheEntry(url: string, body: unknown, ttlMs: number): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO api_cache (url, body, fetched_at, ttl_ms) VALUES (?, ?, ?, ?)
     ON CONFLICT(url) DO UPDATE SET body = excluded.body, fetched_at = excluded.fetched_at, ttl_ms = excluded.ttl_ms;`,
    [url, JSON.stringify(body), Date.now(), ttlMs]
  );
}

export async function getCacheStats(): Promise<{ count: number; totalBytes: number }> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number; totalBytes: number }>(
    'SELECT COUNT(*) as count, SUM(LENGTH(body)) as totalBytes FROM api_cache'
  );
  return row ?? { count: 0, totalBytes: 0 };
}
