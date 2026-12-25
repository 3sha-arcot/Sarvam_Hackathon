import { z } from "zod";
import type { DayMention } from "../contracts/types.ts";

/** A DayMention, written as a form the model can fill in. Our own code turns it into a date. */
export const Day = z.object({
  word: z.enum(["aaj", "kal", "parso", "ravivaar", "somvaar", "mangalvaar", "budhvaar", "guruvaar",
    "shukravaar", "shanivaar"]).nullable(),
  inDays: z.int().nullable(),
  dayOfMonth: z.int().nullable(),
  tense: z.enum(["past", "future", "unclear"]),
}) satisfies z.ZodType<DayMention>;

export const DAY_RULES = `day: when the work will be ready. Our code works out the date, so never write one yourself. Set at most ONE of word, inDays and dayOfMonth, and leave the others null.
- word: aaj, kal, parso, or a weekday in this exact spelling. "Tomorrow" is kal, "day after tomorrow" is parso, "Wednesday" or "budh" is budhvaar.
- inDays: a number of days from now. "Do din mein" is 2, "ek hafte mein" is 7, "narso" is 3.
- dayOfMonth: a date by number. "28 tarikh" is 28.
- tense: "kal" and "parso" can be past or future, so read the verb. "Kal de dunga" is future, "kal de diya tha" is past. If you can't tell, or there is no day, use unclear.
- If they gave two possible days, or only a time or a vague word like "jaldi" or "agle hafte", leave all three null.`;
