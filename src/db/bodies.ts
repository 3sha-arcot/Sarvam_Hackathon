// What each route accepts. The types they must match live in src/contracts/types.ts.
import { z } from "zod";
import type { LinkProposal, TaskDraft } from "@/contracts/types";
import { WEEKDAYS } from "@/core/dates";

const line = (max: number) => z.string().trim().min(1).max(max);
const day = z.iso.date();

export const TodayBody = z.object({ date: day });
export const DoneBody = z.object({ done: z.boolean() });
export const AnswerBody = z.object({ text: line(300) });

export const DraftBody = z.object({
  title: line(80),
  contactName: line(60).nullable(),
  words: z.string().trim().max(500),
  saidOn: day,
  day: z.object({
    word: z.enum(["aaj", "kal", "parso", ...WEEKDAYS]).nullable(),
    inDays: z.int().nullable(),
    dayOfMonth: z.int().nullable(),
    tense: z.enum(["past", "future", "unclear"]),
  }),
  due: day.nullable(),
}) satisfies z.ZodType<TaskDraft>;

export const LinkBody = z.object({
  forTaskId: z.uuid(),
  title: line(80),
  owner: z.enum(["contact", "you"]),
  contactName: line(60).nullable(),
  question: line(300).nullable(),
}).refine((p) => p.owner === "you" || p.contactName !== null) satisfies z.ZodType<LinkProposal>;

/** Reads a task ID from the address. Anything else can't be one of ours. */
export const taskId = (id: string) => z.uuid().parse(id);
