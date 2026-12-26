import "server-only";
import { Pool } from "pg";

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { kukuPool?: Pool };

export function db(): Pool {
  if (!globalForDb.kukuPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("DATABASE_URL is not set. Add it to .env.local.");
    globalForDb.kukuPool = new Pool({ connectionString, max: 10 });
  }
  return globalForDb.kukuPool;
}

/** pgvector accepts the JSON array form, e.g. "[0.1,0.2]". */
export const toVector = (values: number[]) => JSON.stringify(values);
