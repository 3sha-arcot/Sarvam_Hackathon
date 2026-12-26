import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { applyReply } from "./apply";
import { claimVoice } from "./calls";
import { indianMidnight, indianToday } from "./clock";
import { reserveCall } from "./limits";
import { store } from "./store";
import { heard, onDay, planOf, visitor } from "./testing";

let me: Awaited<ReturnType<typeof visitor>>;
let id: string;
const book = (task = id) => reserveCall(me.id, task, "203.0.113.7");

beforeEach(async () => {
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("DAILY_CALL_MINUTES", "100000");
  vi.stubEnv("DAILY_IP_MINUTES", "100000");
  me = await visitor();
  id = (await me.now()).tasks[0].id;
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); });

test("refuses a call the planner didn't ask for", async () => {
  await expect(book()).rejects.toThrow("It isn't time to call them yet.");
  await me.jump("2026-12-30");
  await expect(book()).rejects.toThrow("First tell us whether this got done.");
  await me.done(id, true);
  await expect(book()).rejects.toThrow("closed");
});

test("one call a day, and three in total", async () => {
  await me.done(id, false);
  for (const day of ["2026-12-28", "2026-12-29", "2026-12-30"]) {
    await me.jump(day);
    expect((await book()).mode).toBe("voice");
    await expect(book()).rejects.toThrow();
    await applyReply(me.id, id, heard({}));
  }
  await me.jump("2026-12-31");
  await expect(book()).rejects.toThrow("at most 3 calls");
  expect((await me.now()).tasks[0].calls).toBe(3);
});

test("two taps at the same moment book one call", async () => {
  await me.done(id, false);
  const results = await Promise.allSettled([book(), book(), book()]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect((await me.now()).tasks[0].calls).toBe(1);
});

test("someone with two tasks still gets one call a day", async () => {
  await me.add({ title: "Bookshelf", contactName: "Carpenter", words: "", saidOn: "2026-12-28", day: onDay("kal"), due: null });
  await me.done(id, false);
  await book();
  expect(planOf(await me.now())).toEqual({ "Kitchen cabinets": "wait", Bookshelf: "wait" });
  await expect(book((await me.task("Bookshelf")).id)).rejects.toThrow("It isn't time");
});

test("a reminder is booked as a reminder, and counts", async () => {
  await applyReply(me.id, id, heard({ reply: "firm", day: onDay("budhvaar"), nudgeOk: true, quote: "Budhvaar tak" }));
  await me.jump("2026-12-29");
  expect(await book()).toMatchObject({ type: "reminder", variables: { promise_history: "Budhvaar tak" } });
  expect((await me.now()).tasks[0].calls).toBe(1);
});

test("past the daily cap, calls are typed and cost nothing", async () => {
  const used = await store().minutesSince(indianMidnight());
  vi.stubEnv("DAILY_CALL_MINUTES", String(used + 2));
  await me.done(id, false);
  expect((await book()).mode).toBe("voice");
  await me.jump("2026-12-29");
  expect((await book()).mode).toBe("text");
  expect(await store().minutesSince(indianMidnight())).toBe(used + 2);
});

test("a voice call nobody started gives its minutes back after ten minutes", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-26T06:00:00Z"), toFake: ["Date"] });
  const spent = () => store().minutesSince(indianMidnight());
  const before = await spent();
  await me.done(id, false);
  await book();
  const other = await visitor();
  const theirs = (await other.now()).tasks[0].id;
  await other.done(theirs, false);
  await claimVoice(other.id, (await reserveCall(other.id, theirs, "")).callId);
  expect(await spent()).toBe(before + 4);
  vi.setSystemTime(new Date("2026-12-26T06:11:00Z"));
  expect(await spent()).toBe(before + 2); // the one that started still counts
});

test.each([["0", "lots"], ["0", ""], ["1", "100000"], ["", "100000"]])(
  "SARVAM_FAKE=%j with a cap of %j means typing", async (fake, cap) => {
    vi.stubEnv("SARVAM_FAKE", fake);
    vi.stubEnv("DAILY_CALL_MINUTES", cap);
    await me.done(id, false);
    expect((await book()).mode).toBe("text");
  });

test("the day changes at midnight in India, not in UTC", () => {
  const lateEvening = new Date("2026-12-25T18:29:00Z"); // 23:59 in India
  const justAfter = new Date("2026-12-25T18:31:00Z");
  expect([indianToday(lateEvening), indianToday(justAfter)]).toEqual(["2026-12-25", "2026-12-26"]);
  expect(indianMidnight(justAfter)).toBe("2026-12-25T18:30:00.000Z");
});

test("a story jump and a new IP do not reset the visitor's voice budget", async () => {
  vi.stubEnv("DAILY_SESSION_MINUTES", "2");
  await me.done(id, false);
  expect((await book()).mode).toBe("voice");
  await me.jump("2026-12-29");
  const next = await reserveCall(me.id, id, "203.0.113.91");
  expect(next.mode).toBe("text");
  await expect(claimVoice(me.id, next.callId)).rejects.toThrow("wasn't booked");
});

test("a restart keeps the IP budget, but a different address has its own", async () => {
  vi.stubEnv("DAILY_IP_MINUTES", "2");
  const fresh = async (ip: string) => {
    await me.start({ kind: "game", role: "tailor" });
    return (await reserveCall(me.id, (await me.now()).tasks[0].id, ip)).mode;
  };
  expect(await fresh("203.0.113.92")).toBe("voice");
  expect(await fresh("203.0.113.92")).toBe("text");
  expect(await fresh("203.0.113.93")).toBe("voice");
});

test("deleting your board doesn't give back the minutes you used", async () => {
  vi.stubEnv("DAILY_IP_MINUTES", "2");
  const use = async () => (await reserveCall(me.id, (await me.now()).tasks[0].id, "203.0.113.95")).mode;
  await me.done(id, false);
  expect(await use()).toBe("voice");
  await me.start({ kind: "story", replace: true });
  await me.done((await me.now()).tasks[0].id, false);
  expect(await use()).toBe("text");
});

test("an unclaimed booking cannot cross Indian midnight into a fresh budget", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-26T18:29:00Z"), toFake: ["Date"] });
  vi.stubEnv("DAILY_IP_MINUTES", "2");
  await me.done(id, false);
  const first = await reserveCall(me.id, id, "203.0.113.94");
  expect(first.mode).toBe("voice");
  vi.setSystemTime(new Date("2026-12-26T18:30:00Z"));
  await expect(claimVoice(me.id, first.callId)).rejects.toThrow("wasn't booked");
  await me.jump("2026-12-29");
  expect((await reserveCall(me.id, id, "203.0.113.94")).mode).toBe("voice");
});

test("a call that has to be typed says which limit ran out", async () => {
  const noteWith = async (limit: string) => {
    vi.stubEnv(limit, "0");
    const them = await visitor();
    const task = (await them.now()).tasks[0].id;
    await them.done(task, false);
    const start = await reserveCall(them.id, task, "203.0.113.96");
    vi.stubEnv(limit, "100000");
    expect(start.mode).toBe("text");
    return start.note;
  };
  expect(await noteWith("DAILY_CALL_MINUTES")).toMatch(/^Everyone's voice minutes/);
  expect(await noteWith("DAILY_SESSION_MINUTES")).toMatch(/^You've used your voice minutes/);
  expect(await noteWith("DAILY_IP_MINUTES")).toMatch(/^This internet connection/);
});

test("choosing to type uses no voice minutes, and still counts as a call", async () => {
  const before = await store().minutesSince(indianMidnight());
  await me.done(id, false);
  const start = await reserveCall(me.id, id, "203.0.113.97", { typed: true });
  expect(start.mode).toBe("text");
  expect(start.note).toBeUndefined(); // they chose this, so there's nothing to explain
  expect(await store().minutesSince(indianMidnight())).toBe(before);
  await expect(claimVoice(me.id, start.callId)).rejects.toThrow("wasn't booked");
  await expect(book()).rejects.toThrow("It isn't time");
});
