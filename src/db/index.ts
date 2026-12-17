import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & {
  __schoolMgmtPool?: Pool;
  __schoolMgmtDb?: NodePgDatabase<typeof schema>;
};

function getPool(): Pool {
  if (globalForDb.__schoolMgmtPool) {
    return globalForDb.__schoolMgmtPool;
  }
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required");
  }
  const isRemote = !/localhost|127\.0\.0\.1/.test(databaseUrl);
  const created = new Pool({
    connectionString: databaseUrl,
    ...(isRemote ? { ssl: { rejectUnauthorized: false } } : {}),
  });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__schoolMgmtPool = created;
  }
  return created;
}

function getDb(): NodePgDatabase<typeof schema> {
  if (globalForDb.__schoolMgmtDb) {
    return globalForDb.__schoolMgmtDb;
  }
  const instance = drizzle(getPool(), { schema });
  if (process.env.NODE_ENV !== "production") {
    globalForDb.__schoolMgmtDb = instance;
  }
  return instance;
}

export const db: NodePgDatabase<typeof schema> = new Proxy(
  {} as NodePgDatabase<typeof schema>,
  {
    get(_target, prop, receiver) {
      const instance = getDb();
      const value = Reflect.get(instance, prop, receiver);
      return typeof value === "function" ? value.bind(instance) : value;
    },
  },
);