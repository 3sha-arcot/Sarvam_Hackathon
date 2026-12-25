import { z } from "zod";
import type { DayMention } from "../contracts/types.ts";
import { resolveDate } from "../core/dates.ts";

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

type DayOption = keyof typeof DAYS;
export interface PickedDay {
  day: DayOption; p: number; number: string; numberP: number;
  /** How likely Prism thinks every option is, not just the one it picked. */
  days: Record<DayOption, number>; numbers: Record<string, number>;
}
export const SURE = 0.75; // the same limit as in src/core/planner.ts

/** Never guesses. If Prism isn't sure, there is no day, and the app asks. `today` is the day they said it. */
export function toDay(picked: PickedDay, today?: string): DayMention {
  const day = clearDay(picked);
  return day === NO_DAY && today ? sameDate(picked, today) : day;
}

function clearDay({ day, p, number, numberP }: PickedDay): DayMention {
  if (p < SURE || day === "none" || day === "two") return NO_DAY;
  if (day !== "in_days" && day !== "date") return { ...NO_DAY, word: day, tense: "future" };
  if (numberP < SURE) return NO_DAY;
  return { ...NO_DAY, [day === "date" ? "dayOfMonth" : "inDays"]: Number(number.slice(1)), tense: "future" };
}

/**
 * On a Wednesday, "parso", "do din mein" and "shukravaar" are all the same Friday. When the agent says a day back
 * in other words, Prism splits its answer between them. So we add up the options that land on one date.
 */
function sameDate({ days, numbers }: PickedDay, today: string): DayMention {
  const dates = new Map<string, { p: number; best: number; day: DayMention }>();
  const add = (p: number, mention: Partial<DayMention>) => {
    const day: DayMention = { ...NO_DAY, ...mention, tense: "future" };
    const date = resolveDate(day, today);
    if (!date) return;
    const so = dates.get(date) ?? { p: 0, best: 0, day };
    dates.set(date, { p: so.p + p, best: Math.max(so.best, p), day: p > so.best ? day : so.day });
  };
  for (const word of Object.keys(WORDS) as (keyof typeof WORDS)[]) add(days[word], { word });
  for (const [id, p] of Object.entries(numbers)) {
    add(days.in_days * p, { inDays: Number(id.slice(1)) });
    add(days.date * p, { dayOfMonth: Number(id.slice(1)) });
  }
  return [...dates.values()].find(({ p }) => p >= SURE)?.day ?? NO_DAY; // only one date can be this likely
}
