import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as callback from "@/app/api/auth/callback/route";
import * as google from "@/app/api/auth/google/route";
import * as link from "@/app/api/account/telegram/route";
import * as hook from "@/app/api/telegram/route";
import * as timer from "@/app/api/telegram/tick/route";
import { accounts, type Account } from "@/db/accounts";
import { linkTask } from "@/db/apply";
import { getState } from "@/db/state";
import { handle, type Update } from "./handle";
import { tick } from "./reminders";

interface Sent { chat_id: string; text: string; reply_markup?: { inline_keyboard: { text: string; callback_data: string }[][] } }
let sent: Sent[] = [];
let failOn = "";

beforeEach(async () => {
  vi.stubEnv("ACCOUNTS", "1");
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-token");
  vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "hook-secret");
  vi.stubEnv("CRON_SECRET", "cron-secret");
  sent = []; failOn = "";
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const method = String(url).split("/").pop();
    const body = JSON.parse(String(init?.body ?? "{}"));
    if (method === "sendMessage") {
      if (failOn && body.text.includes(failOn)) return Response.json({ ok: false, description: "blocked" });
      sent.push(body);
    }
    return Response.json({ ok: true, result: method === "getMe" ? { username: "kalpakka_test_bot" } : {} });
  }));
  const old = await accounts().find("signInId", "dev");
  if (old) await accounts().remove(old.id);
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const SITE = "http://localhost";
let number = 0;
const chat = { id: 4242, type: "private" };
const send = (text: string, from = chat) => handle({ update_id: ++number, message: { chat: from, text } }, SITE);
const press = (data: string, from = chat) => handle({ update_id: ++number, callback_query: { id: "q", data, message: { chat: from } } }, SITE);
const last = () => sent.at(-1)!;
const button = (label: RegExp, message = last()) => {
  const found = message.reply_markup?.inline_keyboard.flat().find((b) => label.test(b.text));
  if (!found) throw new Error(`No button ${label} under "${message.text}"`);
  return found.callback_data;
};
const me = async () => (await accounts().find("signInId", "dev")) as Account;
const titles = async () => (await getState((await me()).sessionId!)).tasks.map((t) => t.title);

/** Signs in on the site and returns the code in the "Connect Telegram" link. */
async function signIn() {
  const to = google.GET(new NextRequest(`${SITE}/api/auth/google`));
  const code = new URL(to.headers.get("location")!).searchParams.get("code")!;
  const jar = to.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const done = await callback.GET(new NextRequest(`${SITE}/api/auth/callback?code=${code}`, { headers: { cookie: jar } }));
  const cookie = done.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const res = await link.POST(new NextRequest(`${SITE}/api/account/telegram`, { method: "POST", headers: { cookie } }));
  return new URL(((await res.json()) as { url: string }).url).searchParams.get("start")!;
}
async function connected() {
  const code = await signIn();
  await send(`/start ${code}`);
  await press(button(/Yes/));
}

test("a chat is connected only after a second tap, and the link works once", async () => {
  const code = await signIn();
  await send(`/start ${code}`);
  expect(last().text).toContain("Dev");
  expect((await me()).telegramChat).toBeNull();
  await press(button(/Yes/));
  expect((await me()).telegramChat).toBe("4242");
  await send(`/start ${code}`, { id: 7, type: "private" });
  expect(last().text).toContain("expired");
});

test("a stranger and a group get nothing from any board", async () => {
  await connected();
  await send("/list", { id: 7, type: "private" });
  expect(last().text).toContain("isn't connected");
  const before = sent.length;
  await send("/list", { id: -100, type: "group" });
  expect(sent.length).toBe(before);
});

test("a promise is saved only when you say so", async () => {
  await connected();
  await send("Tailor: blouse parso tak pakka");
  const first = button(/Yes/);
  expect(await titles()).toEqual([]);
  await send("Carpenter: cabinet kal ho jayega");
  const second = button(/Yes/);
  await press(first); // the older button mustn't save the newer promise
  expect(await titles()).toEqual([]);
  await press(second);
  expect(await titles()).toHaveLength(1);
  await press(second);
  expect(await titles()).toHaveLength(1);
});

test("finishing a task asks first, and no doesn't close it", async () => {
  await connected();
  await send("Tailor: blouse parso tak pakka");
  await press(button(/Yes/));
  await send("/list");
  await press(button(/^Done/));
  const [yes, no] = [button(/done/), button(/Not yet/)];
  await press(no);
  const status = async () => (await getState((await me()).sessionId!)).tasks[0].status;
  expect(await status()).toBe("open");
  await press(yes);
  expect(await status()).toBe("done");
});

test("the same message delivered twice is handled once", async () => {
  await connected();
  const update: Update = { update_id: 5_000_000, message: { chat, text: "/list" } };
  const before = sent.length;
  await handle(update, SITE);
  await handle(update, SITE);
  expect(sent.length).toBe(before + 1);
});

test("/stop disconnects the chat", async () => {
  await connected();
  await send("/stop");
  expect((await me()).telegramChat).toBeNull();
});

test("a reminder rings once, and its button finishes it", async () => {
  await connected();
  const now = Date.now();
  await accounts().update((await me()).id, { pet: {
    at: 1, name: "Pakku", strip: "ink", paper: "cream", wear: "none", size: "medium", voice: "sweet", sound: true, roam: true, onTime: 0,
    reminders: [{ id: "a", text: "Chai", from: now - 60_000, due: now - 1000 }, { id: "b", text: "Later", from: now, due: now + 3600_000 }],
  } });
  const evening = new Date(now);
  await tick(evening);
  await tick(evening);
  const rings = sent.filter((s) => s.text.startsWith("⏰"));
  expect(rings.map((r) => r.text)).toEqual(["⏰ Chai"]);
  await press(button(/Ho gaya/, rings[0]));
  const { pet } = await me();
  expect(pet!.reminders.map((r) => r.id)).toEqual(["b"]);
  expect(pet!.onTime).toBe(1);
  expect(pet!.at).toBeGreaterThan(1); // so the site takes this copy over its own
});

test("a reminder about a question opens it, and stays quiet once it's answered", async () => {
  await connected();
  await send("Tailor: blouse parso tak pakka");
  await press(button(/Yes/));
  const board = (await me()).sessionId!;
  const [task] = (await getState(board)).tasks;
  const { tasks } = await linkTask(board, { forTaskId: task.id, title: "Colour", owner: "you", contactName: null, question: "Kaunsa colour?" });
  const mine = tasks.find((x) => x.owner === "you")!;
  const now = Date.now();
  const remind = async (id: string, due: number) => accounts().update((await me()).id, { pet: {
    at: 1, name: "Pakku", strip: "ink", paper: "cream", wear: "none", size: "medium", voice: "sweet", sound: true, roam: true, onTime: 0,
    reminders: [{ id, text: "chai ke saath, jawab: Kaunsa colour?", from: 1, due, taskId: mine.id }],
  } });
  const rings = () => sent.filter((s) => s.text.startsWith("⏰"));
  await remind("a", now - 1000);
  await tick(new Date(now));
  expect(button(/Answer it/, rings()[0])).toBe(`answer:${mine.id}`);
  await press(button(/10 min/, rings()[0]));
  expect((await me()).pet!.reminders[0].taskId).toBe(mine.id);
  await press(button(/Answer it/, rings()[0]));
  await send("Neela");
  expect((await getState(board)).tasks.find((x) => x.id === mine.id)).toMatchObject({ status: "done", answer: "Neela" });
  await remind("b", now - 500);
  await tick(new Date(now));
  expect(rings()).toHaveLength(1);
});

test("a reminder can be put off twice, and then it's done or let go", async () => {
  await connected();
  const now = Date.now();
  await accounts().update((await me()).id, { pet: {
    at: 1, name: "Pakku", strip: "ink", paper: "cream", wear: "none", size: "medium", voice: "sweet", sound: true, roam: true, onTime: 0,
    reminders: [{ id: "a", text: "Chai", from: 1, due: now - 1000 }],
  } });
  const rings = () => sent.filter((s) => s.text.startsWith("⏰"));
  await tick(new Date(now));
  const old = button(/10 min/, rings()[0]);
  await press(old);
  await press(old);
  const { due, snoozes } = (await me()).pet!.reminders[0];
  expect(snoozes).toBe(2);
  await press(old); // the first message still has its button
  expect((await me()).pet!.reminders[0]).toMatchObject({ due, snoozes: 2 });
  await tick(new Date(due + 1000));
  const last = rings().at(-1)!;
  expect(JSON.stringify(last.reply_markup)).not.toContain("10 min");
  await press(button(/Rehne do/, last));
  expect((await me()).pet).toMatchObject({ reminders: [], onTime: 0 });
});

test("one message that fails doesn't make the others ring again", async () => {
  await connected();
  const now = Date.now(), due = now - 1000;
  await accounts().update((await me()).id, { pet: {
    at: 1, name: "Pakku", strip: "ink", paper: "cream", wear: "none", size: "medium", voice: "sweet", sound: true, roam: true, onTime: 0,
    reminders: [{ id: "a", text: "Chai", from: 1, due }, { id: "b", text: "Dawai", from: 1, due }],
  } });
  failOn = "Dawai";
  vi.spyOn(console, "error").mockImplementation(() => {});
  await tick(new Date(now));
  await tick(new Date(now));
  expect(sent.filter((s) => s.text === "⏰ Chai")).toHaveLength(1);
});

test("only Telegram and the timer get through", async () => {
  const post = (route: typeof hook, headers: Record<string, string>) =>
    route.POST(new NextRequest(`${SITE}/api/telegram`, { method: "POST", headers, body: "{}" }));
  expect((await post(hook, {})).status).toBe(401);
  expect((await post(hook, { "x-telegram-bot-api-secret-token": "guess" })).status).toBe(401);
  expect((await post(hook, { "x-telegram-bot-api-secret-token": "hook-secret" })).status).toBe(200);
  expect((await post(timer, {})).status).toBe(401);
  expect((await post(timer, { authorization: "Bearer cron-secret" })).status).toBe(200);
  vi.stubEnv("CRON_SECRET", "");
  expect((await post(timer, { authorization: "Bearer " })).status).toBe(401);
  vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
  expect((await post(hook, {})).status).toBe(404);
});
