// npm run db:load     loads supabase/schema.sql and every migration into an EMPTY database.
// npm run db:migrate  adds the migrations an existing database doesn't have yet. It never removes data.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error("SUPABASE_DB_URL is missing from .env.local");
const migrating = process.argv.includes("--migrate");

const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const client = new pg.Client({
  connectionString: url,
  // Supabase signs its pooler certificate itself, so this encrypts but doesn't verify it.
  ssl: local ? false : { rejectUnauthorized: false },
});

const DIR = "supabase/migrations";
const tables = async () =>
  (await client.query("select tablename from pg_tables where schemaname = 'public'")).rows.map((r) => r.tablename);

await client.connect();
try {
  const found = await tables();
  if (!migrating && found.length > 0) {
    console.error("Stopped: this database already has tables:", found.join(", "));
    process.exitCode = 1;
  } else if (migrating && !found.includes("sessions")) {
    console.error("Stopped: this database is empty. Run `npm run db:load` instead.");
    process.exitCode = 1;
  } else {
    await client.query("begin"); // all of it, or none of it
    if (!migrating) await client.query(await readFile("supabase/schema.sql", "utf8"));
    await client.query(`create table if not exists migrations (name text primary key, ran_at timestamptz not null default now());
      alter table migrations enable row level security; revoke all on migrations from anon, authenticated`);
    const ran = new Set((await client.query("select name from migrations")).rows.map((r) => r.name));
    const todo = (await readdir(DIR)).filter((f) => f.endsWith(".sql") && !ran.has(f)).toSorted();
    for (const name of todo) {
      await client.query(await readFile(`${DIR}/${name}`, "utf8"));
      await client.query("insert into migrations (name) values ($1)", [name]);
    }
    await client.query("commit");
    console.log(migrating ? `Added: ${todo.join(", ") || "nothing new"}.` : `Schema loaded, with ${todo.join(", ")}.`);
  }
} finally {
  await client.end();
}
