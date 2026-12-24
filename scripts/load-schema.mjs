// Loads supabase/schema.sql into an empty database. Refuses if any tables exist.
import { readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error("SUPABASE_DB_URL is missing from .env.local");

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const client = new pg.Client({
  connectionString: url,
  // Supabase signs its pooler certificate itself, so this encrypts but doesn't verify it.
  ssl: local ? false : { rejectUnauthorized: false },
});
await client.connect();
try {
  const { rows } = await client.query(
    "select tablename from pg_tables where schemaname = 'public'",
  );
  if (rows.length > 0) {
    console.error("Stopped: this database already has tables:",
      rows.map((r) => r.tablename).join(", "));
    process.exitCode = 1;
  } else {
    await client.query("begin");
    await client.query(await readFile("supabase/schema.sql", "utf8"));
    await client.query("commit");
    console.log("Schema loaded.");
  }
} finally {
  await client.end();
}
