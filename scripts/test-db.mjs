// npm run test:db  Loads the real SQL into a throwaway Postgres on this computer and checks what it promises.
// It needs initdb and pg_ctl (`brew install postgresql`). It never touches a real database.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";

const dir = await mkdtemp(join(tmpdir(), "kal-pakka-db-"));
const port = 20000 + Math.floor(Math.random() * 20000);
const env = { ...process.env, LC_ALL: "C" }; // Postgres on a Mac won't start without a locale
const run = (command, ...args) => execFileSync(command, args, { env, stdio: ["ignore", "ignore", "inherit"] });
const url = (name) => `postgres://postgres@127.0.0.1:${port}/${name}`;
const loader = (name, ...args) =>
  execFileSync("node", ["scripts/load-schema.mjs", ...args], { env: { ...process.env, SUPABASE_DB_URL: url(name) } }).toString();
const open = async (name) => { const c = new pg.Client({ connectionString: url(name) }); await c.connect(); return c; };

let failed = 0;
const test = async (name, work) => {
  try { await work(); console.log(`  ok  ${name}`); } catch (err) { failed++; console.log(`FAIL  ${name}\n      ${err.message}`); }
};
const id = () => crypto.randomUUID();

run("initdb", "-D", dir, "-U", "postgres", "--auth=trust", "-E", "UTF8");
try {
  run("pg_ctl", "-D", dir, "-o", `-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`, "-l", join(dir, "log"), "-w", "start");
  const admin = await open("postgres");
  // Supabase has these roles already.
  await admin.query("create role anon; create role authenticated; create role service_role bypassrls");
  await admin.query("create database fresh");
  await admin.query("create database older");
  await admin.end();

  await test("loads into an empty database", () => { loader("fresh"); });
  await test("refuses to load twice", () => assert.throws(() => loader("fresh")));
  const old = await open("older");
  await old.query(await readFile("supabase/schema.sql", "utf8"));
  const kept = id();
  await old.query("insert into sessions (id, today) values ($1, '2026-12-22')", [kept]);
  await test("adds itself to a Phase 4 database and keeps its data", async () => {
    loader("older", "--migrate");
    assert.equal((await old.query("select 1 from sessions where id = $1", [kept])).rowCount, 1);
  });
  await test("migrating again adds nothing", () => assert.match(loader("older", "--migrate"), /nothing new/));
  await old.end();

  const db = await open("fresh");
  await db.query("grant usage on schema public to service_role, anon; grant all on sessions, contacts, tasks, promises, calls to service_role");
  await db.query("set role service_role"); // the role our server uses
  const board = async () => {
    const s = id();
    await db.query("insert into sessions (id, kind, today) values ($1, 'own', '2026-12-26')", [s]);
    return s;
  };
  const commit = async (s, changes = [], writes = [], tasks = [], c = db) => (await c.query(
    "select commit_changes($1, $2, $3, $4) as ok", [s, ...[changes, writes, tasks].map((x) => JSON.stringify(x))])).rows[0].ok;
  const item = (rest = {}) => ({ do: "add", item: { id: id(), kind: "event", data: { a: 1 }, ...rest } });
  const task = (rest = {}) => ({
    id: id(), title: "Wiring", owner: "you", contactId: null, status: "open", due: null, calls: 0, lastCall: null,
    nudgeOk: false, blockedBy: null, question: "Kahan?", answer: null, ...rest,
  });
  const count = async (table, s) => Number((await db.query(`select count(*) from ${table} where session_id = $1`, [s])).rows[0].count);

  const s = await board();
  const t = task();
  await test("saves a task and its history together", async () => {
    assert.equal(await commit(s, [{ do: "add_task", task: t }], [item({ taskId: t.id })]), true);
    assert.deepEqual([await count("tasks", s), await count("items", s)], [1, 1]);
  });
  await test("saves nothing when a task has changed", async () => {
    const seen = { id: t.id, status: "open", due: "2026-12-30", blockedBy: null, answer: null };
    assert.equal(await commit(s, [{ do: "set_task", id: t.id, set: { answer: "x" } }], [item()], [seen]), false);
    assert.equal(await count("items", s), 1);
  });
  await test("undoes the task change when a record is out of date", async () => {
    const stale = { do: "set", kind: "job", id: id(), version: 1, state: "completed" };
    assert.equal(await commit(s, [{ do: "set_task", id: t.id, set: { answer: "x" } }], [stale]), false);
    assert.equal((await db.query("select answer from tasks where id = $1", [t.id])).rows[0].answer, null);
  });
  await test("the same key is saved once", async () => {
    assert.equal(await commit(s, [], [item({ kind: "source", key: "k" })]), true);
    assert.equal(await commit(s, [], [item({ kind: "source", key: "k" })]), false);
    assert.equal(await commit(s, [], [{ ...item({ kind: "source", key: "k" }), ifNew: true }]), true);
  });
  await test("one board can't change another", async () => {
    const other = await board();
    assert.equal(await commit(other, [{ do: "set_task", id: t.id, set: { answer: "x" } }]), true); // it finds nothing to change
    assert.equal((await db.query("select answer from tasks where id = $1", [t.id])).rows[0].answer, null);
    const mine = item({ kind: "proposal" });
    await commit(s, [], [mine]);
    assert.equal(await commit(other, [], [{ do: "set", kind: "proposal", id: mine.item.id, version: 1, state: "x" }]), false);
  });
  await test("two requests can't both take the same step", async () => {
    const job = item({ kind: "job" });
    await commit(s, [], [job]);
    const two = await open("fresh");
    const set = { do: "set", kind: "job", id: job.item.id, version: 1, state: "submitted" };
    const won = await Promise.all([commit(s, [], [set]), commit(s, [], [set], [], two)]);
    await two.end();
    assert.deepEqual(won.toSorted(), [false, true]);
  });
  await test("a limit holds when many ask at once", async () => {
    const people = await Promise.all(Array.from({ length: 12 }, () => open("fresh")));
    const [who, caps] = [id(), { session: 3, ip: 100, all: 100, paise: 100000 }];
    const got = await Promise.all(people.map(async (c) => (await c.query("select reserve_usage($1, $2, now() - interval '1 day') as full", [
      JSON.stringify({ id: id(), sessionId: who, ipHash: "h", product: "dub", units: 1, paise: 10, prices: "p" }), JSON.stringify(caps),
    ])).rows[0].full));
    await Promise.all(people.map((c) => c.end()));
    assert.equal(got.filter((x) => x === null).length, 3);
    assert.equal(got.filter((x) => x === "session").length, 9);
  });
  await test("the daily budget counts every product", async () => {
    const row = { id: id(), sessionId: id(), ipHash: "z", product: "tts", units: 1, paise: 71, prices: "p" };
    const caps = { session: 9, ip: 9, all: 9, paise: 100 };
    const { rows } = await db.query("select reserve_usage($1, $2, now() - interval '1 day') as full", [JSON.stringify(row), JSON.stringify(caps)]);
    assert.equal(rows[0].full, "budget"); // 30 paise went to the test above
  });
  await test("deleting a board deletes everything but what was spent", async () => {
    await db.query("insert into files (session_id, id, mime, body) values ($1, $2, 'image/png', 'x')", [s, id()]);
    const call = `insert into calls (session_id, task_id, mode, type, ip_hash, url_issued, minutes, created_at)
      values ($1, $2, 'voice', 'first', 'me', $3, $4, now() - interval '1 hour')`;
    await db.query(call, [s, t.id, true, 2]);
    await db.query(call, [s, t.id, false, 3]); // booked, but it never started
    await db.query("select delete_board($1)", [s]);
    const { rows: [voice] } = await db.query("select sum(units) as n from usage where product = 'voice' and session_id = $1", [s]);
    assert.equal(Number(voice.n), 2);
    assert.deepEqual([await count("items", s), await count("files", s), await count("tasks", s)], [0, 0, 0]);
    assert.ok(Number((await db.query("select count(*) from usage")).rows[0].count) > 0);
  });
  await test("a reply link can be recorded", async () => {
    await db.query("insert into items (session_id, kind, id, data) values ($1, 'reply', $2, '{}')", [await board(), id()]);
  });
  await test("a kept board survives the clearing of old ones", async () => {
    const [saved, old] = [await board(), await board()];
    await db.query("update sessions set keep = true, created_at = now() - interval '3 days' where id = $1", [saved]);
    await db.query("update sessions set created_at = now() - interval '3 days' where id = $1", [old]);
    await db.query("delete from sessions where created_at < now() - interval '2 days' and keep = false");
    assert.equal((await db.query("select 1 from sessions where id in ($1, $2)", [saved, old])).rowCount, 1);
  });
  await test("deleting a saved board leaves the account without one", async () => {
    const [saved, account] = [await board(), id()];
    await db.query("insert into accounts (id, sign_in_id, session_id) values ($1, 'g', $2)", [account, saved]);
    await db.query("select delete_board($1)", [saved]);
    assert.equal((await db.query("select session_id from accounts where id = $1", [account])).rows[0].session_id, null);
  });
  await test("the public key can read and run nothing", async () => {
    await db.query("reset role"); await db.query("set role anon");
    for (const sql of ["select * from accounts", "select * from items", "select * from files", "select * from usage",
      `select commit_changes('${id()}', '[]', '[]', '[]')`]) await assert.rejects(db.query(sql), /permission denied/);
  });
  await db.end();
} finally {
  try { run("pg_ctl", "-D", dir, "-m", "immediate", "stop"); } catch { /* it never started */ }
  await rm(dir, { recursive: true, force: true });
}
console.log(failed ? `${failed} failed` : "All database checks passed");
process.exitCode = failed ? 1 : 0;
