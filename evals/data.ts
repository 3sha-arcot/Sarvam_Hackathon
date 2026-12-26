import { readFileSync } from "node:fs";
import { z } from "zod";
import { Day } from "../src/understand/day.ts";

const Line = z.object({
  id: z.string(),
  task: z.string(),
  words: z.string(),
  reply: z.enum(["firm", "vague", "blocked", "done", "refused", "opt_out"]),
  stuck_with: z.enum(["contact", "another_worker", "supplier", "customer", "unclear"]).nullable(), // only for blocked replies
  day: Day,
  by: z.string(), // who wrote it: initials, or "claude"
});

const read = <T>(file: string, form: z.ZodType<T>) => readFileSync(new URL(file, import.meta.url), "utf8")
  .split("\n").filter(Boolean).map((line) => form.parse(JSON.parse(line)));

export const replies = read("./replies.jsonl", Line);
/** 72 more, for comparing models. Written before any model saw them, and nothing was tuned on them. */
export const moreReplies = read("./replies-more.jsonl", Line.omit({ stuck_with: true, day: true }));
