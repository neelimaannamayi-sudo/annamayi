import mysql, { type Pool, type ResultSetHeader } from "mysql2/promise";
import { migrate, SCHEMA_VERSION } from "./migrate.ts";
import { databaseUrl } from "./db-url.ts";

/**
 * MySQL connection pool. Configure with DATABASE_URL in .env.local, e.g.
 * mysql://annamayi:yourpassword@localhost:3306/annamayi  (or DB_HOST / DB_USER / DB_PASSWORD / DB_NAME, see db-url.ts)
 */
const g = globalThis as unknown as { __annamayiPool?: Pool; __annamayiMigrated?: Promise<void>; __annamayiSchema?: number };

export function pool(): Pool {
  if (!g.__annamayiPool) {
    const url = databaseUrl();
    if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local (or set it in your host's environment variables).");
    g.__annamayiPool = mysql.createPool({ uri: url, connectionLimit: 10, connectTimeout: 5000, charset: "utf8mb4", dateStrings: true, decimalNumbers: true });
  }
  return g.__annamayiPool;
}

/** Brings an older database up to date the first time the site uses it. */
function ready(): Promise<void> {
  if (!g.__annamayiMigrated || g.__annamayiSchema !== SCHEMA_VERSION) {
    g.__annamayiSchema = SCHEMA_VERSION;
    g.__annamayiMigrated = migrate((sql, params) => pool().query(sql, params as never[]))
      .then((done) => { for (const d of done) console.log(`[db] upgraded: ${d}`); })
      .catch((e) => { g.__annamayiMigrated = undefined; throw e; });
  }
  return g.__annamayiMigrated;
}

export async function q<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  await ready();
  const [rows] = await pool().query(sql, params);
  return rows as T[];
}

export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  return (await q<T>(sql, params))[0] ?? null;
}

export async function exec(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  await ready();
  const [res] = await pool().query(sql, params);
  return res as ResultSetHeader;
}

/** Runs fn inside a transaction on a single connection. */
export async function tx<T>(fn: (c: { exec: typeof exec; q: typeof q }) => Promise<T>): Promise<T> {
  await ready();
  const conn = await pool().getConnection();
  try {
    await conn.beginTransaction();
    const api = {
      exec: async (sql: string, params: unknown[] = []) => (await conn.query(sql, params))[0] as ResultSetHeader,
      q: async <R,>(sql: string, params: unknown[] = []) => (await conn.query(sql, params))[0] as R[],
    };
    const out = await fn(api as never);
    await conn.commit();
    return out;
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
