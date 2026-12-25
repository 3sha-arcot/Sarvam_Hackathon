import { expect, test } from "vitest";
import type { DayMention, Tense } from "../contracts/types.ts";
import { addDays, resolveDate, WEEKDAYS } from "./dates.ts";

const none: DayMention = { word: null, inDays: null, dayOfMonth: null, tense: "future" };
const word = (w: string, tense: Tense = "future"): DayMention => ({ ...none, word: w, tense });
const MONDAY = "2026-12-28";

test.each([
  ["kal, still to come", word("kal"), MONDAY, "2026-12-29"],
  ["kal, already gone", word("kal", "past"), MONDAY, "2026-12-27"],
  ["parso, still to come", word("parso"), MONDAY, "2026-12-30"],
  ["parso, already gone", word("parso", "past"), MONDAY, "2026-12-26"],
  ["aaj", word("aaj"), MONDAY, MONDAY],
  ["Kal with a capital and a space", word(" Kal "), MONDAY, "2026-12-29"],
  ["kal over a month end", word("kal"), "2026-11-30", "2026-12-01"],
  ["parso over a year end", word("parso"), "2026-12-30", "2027-01-01"],
  ["kal on Feb 28 in a leap year", word("kal"), "2028-02-28", "2028-02-29"],
  ["do din mein", { ...none, inDays: 2 }, MONDAY, "2026-12-30"],
  ["do din mein over a year end", { ...none, inDays: 2 }, "2026-12-31", "2027-01-02"],
  ["28 tarikh, later this month", { ...none, dayOfMonth: 28 }, "2026-12-25", "2026-12-28"],
  ["28 tarikh, said on the 28th", { ...none, dayOfMonth: 28 }, MONDAY, MONDAY],
  ["2 tarikh, so next month", { ...none, dayOfMonth: 2 }, MONDAY, "2027-01-02"],
  ["31 tarikh, said in February", { ...none, dayOfMonth: 31 }, "2027-02-10", null],
])("%s", (_, day, anchor, expected) => {
  expect(resolveDate(day, anchor)).toBe(expected);
});

test("each weekday means the next one, and today's name means next week", () => {
  const found = WEEKDAYS.map((w) => resolveDate(word(w), MONDAY));
  expect(found).toEqual(["2027-01-03", "2027-01-04", "2026-12-29", "2026-12-30",
    "2026-12-31", "2027-01-01", "2027-01-02"]);
});

test("a voice note counts from the day it was sent", () => {
  expect(resolveDate(word("kal"), "2026-12-20")).toBe("2026-12-21");
});

test.each([
  ["nothing was said", none],
  ["kal without knowing past or future", word("kal", "unclear")],
  ["a past weekday", word("budhvaar", "past")],
  ["a word we don't know", word("jaldi")],
  ["two different answers", { ...none, word: "kal", inDays: 2 }],
  ["a silly number of days", { ...none, inDays: 400 }],
  ["half a day", { ...none, inDays: 0.5 }],
  ["40 tarikh", { ...none, dayOfMonth: 40 }],
  ["a past date by number", { ...none, dayOfMonth: 5, tense: "past" as const }],
])("asks instead of guessing: %s", (_, day) => {
  expect(resolveDate(day, MONDAY)).toBeNull();
});

test("addDays goes both ways", () => {
  expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
});
