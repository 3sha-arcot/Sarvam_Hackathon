import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Turn } from "@/contracts/types";
import { claimVoice, confirmCall, finishCall, getCall, getOpenCall, saveTurns } from "./calls";
import { indianMidnight } from "./clock";
import { reserveCall } from "./limits";
import { store } from "./store";
import { heard, onDay, visitor } from "./testing";

const turns: Turn[] = [{ who: "agent", text: "Kab tak?" }, { who: "contact", text: "Budhvaar tak pakka" }];
const wednesday = heard({ reply: "firm", day: onDay("budhvaar"), quote: "Budhvaar tak pakka" });
const spent = () => store().minutesSince(indianMidnight());

let me: Awaited<ReturnType<typeof visitor>>;
let task: string;
let callId: string;
const finish = (understanding = wednesday) => finishCall(me.id, callId, { turns, understanding });
const promises = async () => (await me.now()).promises.map((p) => p.words);

beforeEach(async () => {
  vi.useFakeTimers({ now: new Date("2026-12-26T06:00:00Z"), toFake: ["Date"] });
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("DAILY_CALL_MINUTES", "100000");
  me = await visitor();
  task = (await me.now()).tasks[0].id;
  await me.done(task, false);
  callId = (await reserveCall(me.id, task, "203.0.113.7")).callId;
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

test("a finished call changes the task's date and keeps what was said", async () => {
  const before = (await promises()).length;
  const r = await finish();
  expect(r).toMatchObject({ callId, outcome: "save_new_date", proposal: null, understanding: wednesday });
  expect(r.state.tasks[0].due).toBe("2026-12-30");
  expect(await promises()).toHaveLength(before + 1);
  expect(await getCall(me.id, callId)).toMatchObject({ turns, variables: { task: "Kitchen cabinets" } });
});

test("finishing again gives the same answer and saves nothing twice", async () => {
  const first = await finish();
  const words = await promises();
  expect(await finish(heard({ reply: "opt_out" }))).toEqual(first);
  expect(await promises()).toEqual(words);
});

test("two finishes at the same moment save one promise", async () => {
  const before = (await promises()).length;
  await Promise.allSettled([finish(), finish(), finish()]);
  expect(await promises()).toHaveLength(before + 1);
});

test("if saving fails, they can try again", async () => {
  vi.spyOn(store(), "apply").mockRejectedValueOnce(new Error("Database: gone"));
  await expect(finish()).rejects.toThrow("Database: gone");
  expect((await finish()).outcome).toBe("save_new_date");
});

test("a correction is trusted, and works once", async () => {
  await expect(confirmCall(me.id, callId, wednesday)).rejects.toThrow("isn't finished yet");
  const before = await promises();
  expect((await finish({ ...wednesday, p: 0.6 })).outcome).toBe("check_with_you");
  expect(await promises()).toEqual(before);
  const fixed = await confirmCall(me.id, callId, { ...wednesday, p: 0.6 });
  expect(fixed).toMatchObject({ callId, outcome: "save_new_date", understanding: { p: 1, stuckP: 1 } });
  expect(await confirmCall(me.id, callId, heard({ reply: "opt_out" }))).toEqual(fixed);
  expect(await promises()).toHaveLength(before.length + 1);
});

test("a result nobody was asked to check can't be changed", async () => {
  await finish();
  expect((await confirmCall(me.id, callId, heard({ reply: "opt_out" }))).outcome).toBe("save_new_date");
  expect((await me.now()).tasks[0].status).toBe("open");
});

test("if saving a correction fails, they can try again", async () => {
  await finish({ ...wednesday, p: 0.6 });
  vi.spyOn(store(), "apply").mockRejectedValueOnce(new Error("Database: gone"));
  await expect(confirmCall(me.id, callId, wednesday)).rejects.toThrow("Database: gone");
  expect((await confirmCall(me.id, callId, wednesday)).outcome).toBe("save_new_date");
});

test("another visitor can't read, start, finish or correct the call", async () => {
  const other = await visitor();
  await expect(getCall(other.id, callId)).rejects.toThrow("couldn't find that call");
  await expect(getOpenCall(other.id, callId)).rejects.toThrow("couldn't find that call");
  await expect(claimVoice(other.id, callId)).rejects.toThrow("wasn't booked");
  await expect(finishCall(other.id, callId, { turns, understanding: wednesday })).rejects.toThrow("couldn't find");
  await expect(confirmCall(other.id, callId, wednesday)).rejects.toThrow("couldn't find");
});

test("a booked call starts once, even with two taps", async () => {
  const taps = await Promise.allSettled([claimVoice(me.id, callId), claimVoice(me.id, callId)]);
  expect(taps.filter((t) => t.status === "fulfilled")).toHaveLength(1);
});

test("a call can't start late, after it ended, or if it is typed", async () => {
  vi.setSystemTime(new Date("2026-12-26T06:10:00Z"));
  await expect(claimVoice(me.id, callId)).rejects.toThrow("wasn't booked");
  vi.setSystemTime(new Date("2026-12-26T06:01:00Z"));
  await finish();
  await expect(claimVoice(me.id, callId)).rejects.toThrow("wasn't booked");
  vi.stubEnv("DAILY_CALL_MINUTES", "0");
  await me.jump("2026-12-29");
  await me.jump("2026-12-31");
  await me.done(task, false);
  const typed = await reserveCall(me.id, task, "");
  expect(typed.mode).toBe("text");
  await expect(claimVoice(me.id, typed.callId)).rejects.toThrow("wasn't booked");
});

test.each([["typed instead", false, 90, 0], ["40 seconds", true, 40, 1], ["90 seconds", true, 90, 2],
  ["left open for an hour", true, 3600, 2]])("minutes used: %s", async (_, voice, seconds, minutes) => {
  const before = (await spent()) - 2; // booking set 2 aside
  if (voice) await claimVoice(me.id, callId);
  vi.setSystemTime(new Date(Date.parse("2026-12-26T06:00:00Z") + seconds * 1000));
  await finish();
  expect(await spent()).toBe(before + minutes);
});

test("typed lines are kept, up to a limit, until the call is over", async () => {
  const call = await getOpenCall(me.id, callId);
  await saveTurns(call, turns);
  expect((await getOpenCall(me.id, callId)).turns).toEqual(turns);
  await saveTurns(call, Array.from({ length: 12 }, () => turns[1]));
  await expect(getOpenCall(me.id, callId)).rejects.toThrow("long enough");
  await finish();
  await expect(saveTurns(call, turns)).rejects.toThrow("already over");
  await expect(getOpenCall(me.id, callId)).rejects.toThrow("already over");
});
