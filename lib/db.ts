import { deployHost } from "./env";
import type { Pool, PoolClient } from "pg";
import type { PGlite } from "@electric-sql/pglite";

export type Row = Record<string, any>;
export type Query = <T = Row>(text: string, params?: unknown[]) => Promise<T[]>;
type Driver = { q: Query; exec: (sql: string) => Promise<void>; tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>; end: () => Promise<void> };

const g = globalThis as unknown as { __earnovaDb?: Promise<Driver> };

// Production uses PostgreSQL through DATABASE_URL. Without it the app runs an embedded
// Postgres (PGlite) stored in ./.data so the project works with no external services.
async function connect(): Promise<Driver> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pg = (await import("pg")).default;
    pg.types.setTypeParser(1082, (v) => v);
    pg.types.setTypeParser(1700, (v) => Number(v));
    pg.types.setTypeParser(20, (v) => Number(v));
    const local = /@(localhost|127\.0\.0\.1)|host=\//.test(url);
    const pool: Pool = new pg.Pool({
      connectionString: url,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: process.env.DATABASE_SSL_NO_VERIFY !== "1" },
    });
    pool.on("error", (e) => console.error("Postgres pool error:", e.message));
    const wrap = (c: Pool | PoolClient): Query => async (t, p) => (await c.query(t, p as any[])).rows;
    return {
      q: wrap(pool),
      exec: async (s) => void (await pool.query(s)),
      tx: async (fn) => {
        const c = await pool.connect();
        try {
          await c.query("begin");
          const r = await fn(wrap(c));
          await c.query("commit");
          return r;
        } catch (e) {
          await c.query("rollback");
          throw e;
        } finally {
          c.release();
        }
      },
      end: () => pool.end(),
    };
  }
  if (deployHost()) throw new Error("DATABASE_URL is required on hosts that do not keep files. See README.md.");
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  const dir = process.env.PGLITE_DIR ?? ".data/pglite";
  mkdirSync(dir, { recursive: true });
  const lite: PGlite = await PGlite.create(dir, {
    parsers: { 1082: (v: string) => v, 1700: (v: string) => Number(v), 20: (v: string) => Number(v) },
  });
  const wrap = (c: { query: PGlite["query"] }): Query => async (t, p) => (await c.query(t, p as any[])).rows as any[];
  const driver: Driver = {
    q: wrap(lite),
    exec: async (s) => void (await lite.exec(s)),
    tx: (fn) => lite.transaction((t) => fn(wrap(t as any))) as Promise<any>,
    end: () => lite.close(),
  };
  const { setup } = await import("@/db/setup");
  await setup(driver);
  return driver;
}

export function db() {
  return (g.__earnovaDb ??= connect().catch((e) => {
    g.__earnovaDb = undefined;
    throw e;
  }));
}
export const q: Query = async (t, p) => (await db()).q(t, p);
export const one = async <T = Row>(t: string, p?: unknown[]) => (await q<T>(t, p))[0] as T | undefined;
export const tx = async <T>(fn: (q: Query) => Promise<T>) => (await db()).tx(fn);
export type { Driver };
