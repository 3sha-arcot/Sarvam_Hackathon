import { z } from "zod";
import type { DayMention } from "../contracts/types.ts";

/** A DayMention as a schema. The labels in evals/ use it. */
export const Day = z.object({
  word: z.enum(["aaj", "kal", "parso", "ravivaar", "somvaar", "mangalvaar", "budhvaar", "guruvaar",
    "shukravaar", "shanivaar"]).nullable(),
  inDays: z.int().nullable(),
  dayOfMonth: z.int().nullable(),
  tense: z.enum(["past", "future", "unclear"]),
}) satisfies z.ZodType<DayMention>;

export const NO_DAY: DayMention = { word: null, inDays: null, dayOfMonth: null, tense: "unclear" };

const WORDS = {
  aaj: "Today (aaj), including tonight",
  kal: "Tomorrow (kal, in the future)",
  parso: "The day after tomorrow (parso, in the future)",
  ravivaar: "On Sunday (ravivaar, itvaar)",
  somvaar: "On Monday (somvaar)",
  mangalvaar: "On Tuesday (mangalvaar)",
  budhvaar: "On Wednesday (budhvaar)",
  guruvaar: "On Thursday (guruvaar)",
  shukravaar: "On Friday (shukravaar)",
  shanivaar: "On Saturday (shanivaar)",
} satisfies Record<NonNullable<DayMention["word"]>, string>;

/** Prism picks the day from this list, because it says how sure it is and gives the same answer each time. */
export const DAYS = {
  none: "They gave no day, or a vague one such as jaldi or next week",
  two: "They gave two possible days, or a range such as four or five days",
  ...WORDS,
  in_days: "After a number of days or weeks, such as do din mein, ek hafte mein or narso",
  date: "On a date of the month, such as 28 tarikh",
};
/** The number in "do din mein" or "28 tarikh". Only read when the day is in_days or date. */
export const NUMBERS = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [`n${i + 1}`, `${i + 1}`]));

export interface PickedDay { day: keyof typeof DAYS; p: number; number: string; numberP: number }
export const SURE = 0.75; // the same limit as in src/core/planner.ts

/** Never guesses. If Prism isn't sure, there is no day, and the app asks. */
export function toDay({ day, p, number, numberP }: PickedDay): DayMention {
  if (p < SURE || day === "none" || day === "two") return NO_DAY;
  if (day !== "in_days" && day !== "date") return { ...NO_DAY, word: day, tense: "future" };
  if (numberP < SURE) return NO_DAY;
  return { ...NO_DAY, [day === "date" ? "dayOfMonth" : "inDays"]: Number(number.slice(1)), tense: "future" };
}
