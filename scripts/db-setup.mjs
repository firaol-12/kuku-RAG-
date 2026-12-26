// Applies db/schema.sql to DATABASE_URL. Run with: npm run db:setup
import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local first.");
  process.exit(1);
}

const sql = await readFile(new URL("../db/schema.sql", import.meta.url), "utf8");
const client = new pg.Client({ connectionString: url });
try {
  await client.connect();
  await client.query(sql);
  console.log("Database schema is up to date.");
} catch (err) {
  console.error("Schema setup failed:", err.message);
  if (/permission denied.*extension|must be superuser/i.test(err.message)) {
    console.error('Enable pgvector once as a superuser:  sudo -u postgres psql -d kuku -c "CREATE EXTENSION vector"');
  }
  process.exitCode = 1;
} finally {
  await client.end();
}
