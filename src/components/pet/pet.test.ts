import { describe, expect, test } from "vitest";
import type { AppState, Task } from "@/contracts/types";
import { bedAfter, byTime, canSnooze, DAY, HOUR, indianDayStart, isNight, leftWords, MIN, moodFor, popsPassed, promisesOn, remindersAsItems, restFor, snoozed, type Item, type Reminder } from "./mood";
import { fill, say, VOICES } from "./lines";
import { readWhen } from "./when";

const NOON = Date.parse("2026-12-26T12:00:00+05:30");

describe("how it feels", () => {
  const long = { from: 0, due: 10 * DAY }, short = { from: 0, due: 10 * MIN };
  test.each([
    [short, 1 * MIN, "happy"], [short, 4 * MIN, "alert"], [short, 7 * MIN, "nervous"], [short, 9.5 * MIN, "panic"], [short, 10 * MIN, "late"],
    [long, 1 * DAY, "happy"], [long, 5 * DAY, "happy"], [long, 7.5 * DAY, "alert"], [long, 9.2 * DAY, "nervous"], [long, 10 * DAY - 2 * HOUR, "nervous"], [long, 10 * DAY - 30 * MIN, "panic"],
  ] as const)("%j at %d is %s", (item, now, mood) => expect(moodFor(item, now)).toBe(mood));
  test("never gets calmer as the time runs out", () => {
    const order = ["happy", "alert", "nervous", "panic", "late"];
    for (const due of [2 * MIN, 45 * MIN, 5 * HOUR, 3 * DAY, 40 * DAY]) {
      const seen = Array.from({ length: 200 }, (_, i) => order.indexOf(moodFor({ from: 0, due }, (due * i) / 199)));
      expect(seen).toEqual(seen.toSorted((a, b) => a - b));
      expect(seen.at(-1)).toBe(4);
    }
  });
});

describe("when it speaks up", () => {
  const item: Item = { key: "a", kind: "reminder", title: "Tank", who: null, words: null, from: 0, due: 20 * MIN };
  test("once before, once on time, and twice after", () => {
    expect([0, 12, 14, 20, 31, 51, 600].map((m) => popsPassed(item, m * MIN))).toEqual([0, 0, 1, 2, 3, 4, 4]);
  });
  test("a very short one has no early warning", () => expect(popsPassed({ ...item, due: 2 * MIN }, 1.9 * MIN)).toBe(0));
  test("a promise: in the morning and in the evening of its day, and then it stops", () => {
    const due = indianDayStart(NOON) + 18 * HOUR, promise: Item = { ...item, kind: "promise", due };
    expect([8, 10, 17, 19, 90].map((h) => popsPassed(promise, indianDayStart(NOON) + h * HOUR))).toEqual([0, 1, 1, 2, 2]);
  });
});

test("ten more minutes twice, and a third is never offered", () => {
  const first: Reminder = { id: "a", text: "Tank", from: 0, due: MIN, taskId: "t" };
  const twice = snoozed(snoozed(first, 2 * MIN), 20 * MIN);
  expect([first, snoozed(first, 2 * MIN), twice].map(canSnooze)).toEqual([true, true, false]);
  expect(twice).toEqual({ ...first, from: 20 * MIN, due: 30 * MIN, snoozes: 2 });
  expect(remindersAsItems([twice]).map(canSnooze)).toEqual([false]);
});

describe("promises on the board", () => {
  const task = (over: Partial<Task>): Task => ({ id: "t", title: "Cabinets", owner: "contact", contactId: "c", contactName: "Carpenter", status: "open", due: "2026-12-30", calls: 0, lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null, ...over });
  const board = (today: string, tasks: Task[]): AppState => ({ today, kind: "own", tasks, plan: {}, root: {}, promises: [{ id: "p", taskId: "t", words: "Budhvaar tak pakka", saidOn: "2026-12-26", due: "2026-12-30", kept: null }] });
  test("counts to six in the evening in India", () => {
    const [one] = promisesOn(board("2026-12-26", [task({})]), NOON);
    expect(new Date(one.due).toISOString()).toBe("2026-12-30T12:30:00.000Z");
    expect(one).toMatchObject({ who: "Carpenter", words: "Budhvaar tak pakka", kind: "promise" });
  });
  test("counts days from the story's own calendar", () => {
    const [one] = promisesOn(board("2026-12-30", [task({})]), NOON); // in the story it's already that day
    expect(one.due).toBe(indianDayStart(NOON) + 18 * HOUR);
  });
  test("leaves out finished work, your own part and anything without a day", () =>
    expect(promisesOn(board("2026-12-26", [task({ status: "done" }), task({ owner: "you" }), task({ due: null })]), NOON)).toEqual([]));
  test("the most urgent comes first", () =>
    expect(byTime([{ due: 5 }, { due: 2 }] as Item[]).map((i) => i.due)).toEqual([2, 5]));
});

test("says how long is left", () => {
  expect([500, 42_000, 12 * MIN, HOUR, 3 * HOUR, 2 * DAY, -5 * MIN].map((ms) => leftWords(NOON + ms, NOON))).toEqual(["1 sec", "42 sec", "12 min", "1 ghanta", "3 ghante", "2 din", "5 min"]);
});
test.each([["00:00", "1 din"], ["00:20", "1 din"], ["05:59", "1 din"], ["06:00", "1 din"], ["12:00", "1 din"], ["17:59", "1 din"], ["20:00", "22 ghante"], ["23:59", "18 ghante"]])("counts days on the calendar at %s", (time, tomorrow) => {
  const now = Date.parse(`2026-12-28T${time}:00+05:30`), evening = (day: string) => Date.parse(`2026-12-${day}T18:00:00+05:30`);
  expect(["29", "30", "31", "26"].map((day) => leftWords(evening(day), now))).toEqual([tomorrow, "2 din", "3 din", "2 din"]); // the last one is two days late
});
test("knows when it's night in India", () => {
  expect(["23:30", "03:00", "06:00", "22:59"].map((t) => isNight(Date.parse(`2026-12-26T${t}:00+05:30`)))).toEqual([true, true, false, false]);
});

test("left alone it makes its bed, then sleeps in it, and sooner at night", () => {
  expect([0, 179, 180, 182, 183, 9000].map((s) => restFor(s * 1000, false))).toEqual([null, null, "making", "making", "in", "in"]);
  expect([19, 20, 23].map((s) => restFor(s * 1000, true))).toEqual([null, "making", "in"]);
  expect(restFor(-5000, true)).toBeNull(); // the clock was set back
  expect([0, 2999, 3000].map(bedAfter)).toEqual(["making", "making", "in"]); // when you send it
});

describe("a time in what you type", () => {
  const at = (h: number, m = 0, day = 26) => new Date(2026, 11, day, h, m).getTime(), now = at(11);
  test.each([
    ["Paani ka tank 20 min", "Paani ka tank", now + 20 * MIN], ["20 min mein tank", "tank", now + 20 * MIN], ["in 5 minutes call Maa", "call Maa", now + 5 * MIN],
    ["aadhe ghante mein chai", "chai", now + 30 * MIN], ["dedh ghanta baad cooker", "cooker", now + 90 * MIN], ["2 hours laundry", "laundry", now + 2 * HOUR],
    ["dawai raat 9 baje", "dawai", at(21)], ["bank subah 10 baje", "bank", at(10, 0, 27)], ["call 5:30 pm", "call", at(17, 30)], ["gym 5 baje", "gym", at(17)],
    ["doodh 9 baje", "doodh", at(21)], ["bill kal 10 baje", "bill", at(10, 0, 27)], ["kal shaam 6 baje mehmaan", "mehmaan", at(18, 0, 27)],
  ])("%s", (typed, text, due) => expect(readWhen(typed, now)).toEqual({ text, due }));
  test.each(["Paani ka tank", "2 switch lagana", "kal", "aaj subah 9 baje dawai", "25 baje"])("asks when there's no clear time ahead: %s", (typed) => expect(readWhen(typed, now).due).toBeNull());
});

describe("what it says", () => {
  test("every voice has a line for every moment", () => {
    for (const lines of Object.values(VOICES)) for (const list of Object.values(lines.says)) expect(list.length).toBeGreaterThan(0);
  });
  test("no line is left with an empty place in it", () => {
    for (const [voice, lines] of Object.entries(VOICES)) for (const [moment, list] of Object.entries(lines.says)) for (const line of list) {
      expect(fill(line, { title: "Tank", left: "5 min", who: "Carpenter", name: "Pakku" }), `${voice} ${moment}`).not.toMatch(/[{}]/);
    }
  });
  test("doesn't say the same thing twice in a row", () => {
    const first = say("sweet", "boop", {}, () => 0);
    expect(say("sweet", "boop", {}, () => 0, first)).not.toBe(first);
  });
});
