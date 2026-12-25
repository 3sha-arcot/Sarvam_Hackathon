import { expect, test, vi } from "vitest";
import { onDay, visitor } from "./testing";

const draft = { title: "Blouse", contactName: "Tailor", words: "Kal pakka", saidOn: "2026-12-20", day: onDay("kal"), due: "2026-12-21" };

test("two visitors never see or change each other's data", async () => {
  const [riya, other] = [await visitor(), await visitor()];
  await riya.add(draft);
  expect((await riya.now()).tasks).toHaveLength(2);
  expect((await other.now()).tasks).toHaveLength(1);
  const hers = (await riya.now()).tasks[0].id;
  expect((await other.done(hers, true)).status).toBe(404);
  expect((await other.answer(hers, "haan")).status).toBe(404);
  expect((await other.link({ forTaskId: hers, title: "X", owner: "you", contactName: null, question: null })).status).toBe(404);
  expect((await riya.now()).tasks[0].status).toBe("open");
});

test("starting again gives a fresh story and a cookie scripts can't read", async () => {
  const me = await visitor();
  await me.add(draft);
  const res = await me.start();
  expect(res.headers.get("set-cookie")).toMatch(/HttpOnly; SameSite=Lax/);
  expect((await me.now()).tasks).toHaveLength(1);
});

test("without a session, every route says what to do", async () => {
  const me = await visitor();
  await me.start({ kind: "nonsense" }); // refused, so the old cookie stays
  expect((await me.state()).status).toBe(200);
  const { NextRequest } = await import("next/server");
  const { GET } = await import("@/app/api/state/route");
  for (const cookie of ["", "kal_pakka=abc", `kal_pakka=${crypto.randomUUID()}`]) {
    const res = await GET(new NextRequest("http://localhost/api/state", { headers: { cookie } }));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe("Please start the story first.");
  }
});

test("an old voice note is saved with the day it was sent", async () => {
  const me = await visitor();
  const s = await (await me.add(draft)).json();
  expect(s.promises.at(-1)).toMatchObject({ saidOn: "2026-12-20", due: "2026-12-21", words: "Kal pakka" });
  expect(s.plan[s.tasks.at(-1).id]).toBe("ask_you_if_done");
});

test("the time only jumps forward, to real dates", async () => {
  const me = await visitor();
  expect((await me.jump("2026-12-30")).status).toBe(200);
  expect((await me.jump("2026-12-29")).status).toBe(400);
  expect((await me.jump("2027-02-30")).status).toBe(400);
  expect((await me.now()).today).toBe("2026-12-30");
});

test.each([
  ["no title", { ...draft, title: " " }],
  ["a promise from the future", { ...draft, saidOn: "2026-12-29", due: null }],
  ["a due date before it was said", { ...draft, due: "2026-12-19" }],
  ["a day word we don't use", { ...draft, day: onDay("tomorrow") }],
])("refuses a task with %s", async (_, body) => {
  const me = await visitor();
  const res = await me.add(body);
  expect(res.status).toBe(400);
  expect((await res.json()).error).toMatch(/\.$/);
});

test("only a task that waits for you takes an answer", async () => {
  const me = await visitor();
  expect((await me.answer((await me.now()).tasks[0].id, "haan")).status).toBe(409);
});

test("linking to a person needs their name", async () => {
  const me = await visitor();
  const forTaskId = (await me.now()).tasks[0].id;
  expect((await me.link({ forTaskId, title: "Wiring", owner: "contact", contactName: null, question: null })).status).toBe(400);
});

test("a surprise failure never shows its details", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { answer } = await import("./errors");
  const res = await answer(async () => { throw new Error("password=hunter2"); });
  expect(res.status).toBe(500);
  expect(await res.text()).not.toContain("hunter2");
  log.mockRestore();
});

test.each([["tailor", "Tailor"], ["carpenter", "Carpenter"], ["ac_mechanic", "AC mechanic"]])(
  "a game with the %s starts with one callable task", async (role, contactName) => {
    const me = await visitor();
    expect((await me.start({ kind: "game" })).status).toBe(400);
    await me.start({ kind: "game", role });
    const state = await me.now();
    expect(state.kind).toBe("game");
    expect(state.tasks).toMatchObject([{ contactName, due: null }]);
    expect(state.plan[state.tasks[0].id]).toBe("call_them");
    expect(state.promises).toEqual([]);
  });

test("starting a session clears sessions older than two days and their calls", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-26T00:00:00Z"), toFake: ["Date"] });
  try {
    const { reserveCall } = await import("./limits");
    const { store } = await import("./store");
    const old = await visitor();
    const task = (await old.now()).tasks[0].id;
    await old.done(task, false);
    const call = await reserveCall(old.id, task, "");
    vi.setSystemTime(new Date("2026-12-28T00:00:00Z"));
    const current = await visitor();
    expect((await old.state()).status).toBe(200);
    vi.setSystemTime(new Date("2026-12-28T00:00:01Z"));
    await visitor();
    expect((await old.state()).status).toBe(401);
    expect(await store().loadCall(old.id, call.callId)).toBeNull();
    expect((await current.state()).status).toBe(200);
  } finally {
    vi.useRealTimers();
  }
});
