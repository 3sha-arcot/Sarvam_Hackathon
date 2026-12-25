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

export const replies = readFileSync(new URL("./replies.jsonl", import.meta.url), "utf8")
  .split("\n").filter(Boolean).map((line) => Line.parse(JSON.parse(line)));
