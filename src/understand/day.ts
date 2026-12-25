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
