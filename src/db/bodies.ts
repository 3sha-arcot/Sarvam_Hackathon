// What each route accepts. The types they must match live in src/contracts/types.ts.
import { z } from "zod";
import type { LinkProposal, TaskDraft } from "@/contracts/types";
import { WEEKDAYS } from "@/core/dates";
import { LOCALES } from "@/contracts/locales";
import { LANGS } from "@/core/languages";

const line = (max: number) => z.string().trim().min(1).max(max);
const day = z.iso.date();

export const TodayBody = z.object({ date: day });
export const DoneBody = z.object({ done: z.boolean() });
export const AnswerBody = z.object({ text: line(300), draftId: z.uuid().optional() });

export const DraftBody = z.object({
  localizedEvidence: z.object({
    sourceId: z.uuid(), originalText: z.string().min(1).max(1000), originalLocale: z.enum(LOCALES).nullable(),
    detectedLocale: z.enum(LOCALES).optional(), detectedConfidence: z.number().min(0).max(1).optional(),
    canonicalText: z.string().max(4000).optional(), canonicalLocale: z.literal("en").optional(),
    translationState: z.enum(["none", "pending", "translated", "needs_review", "failed"]),
    translationModel: z.literal("sarvam-translate:v1").optional(),
  }).optional(),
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

export const lang = z.enum(LANGS);
/** A form's text field. An empty one counts as missing. */
export const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" && value.trim() ? value.trim() : null;
};
export const WorkspaceBody = z.union([
  z.strictObject({ contactId: z.uuid(), lang }),
  z.strictObject({ uiLang: lang.optional(), audioLang: lang.optional() }),
]);
export const CandidateBody = z.discriminatedUnion("do", [
  z.object({
    do: z.literal("accept"), version: z.int(), title: line(80), contactName: line(60), saidOn: day, due: day.nullable(),
  }),
  z.object({ do: z.literal("reject"), version: z.int() }),
]);
export const ManyBody = z.object({ text: line(8000), saidOn: day.nullable() });
export const PassOnBody = z.strictObject({ taskId: z.uuid(), to: lang });
export const LanguageBody = z.object({ text: line(2000), from: lang.nullable(), to: z.union([lang, z.literal("roman"), z.literal("detect")]) });
export const TranslateDocumentBody = z.union([
  z.strictObject({ taskId: z.uuid(), to: lang }), z.strictObject({ sourceId: z.uuid(), from: lang, to: lang }),
]);
export const SpeakBody = z.object({ taskId: z.uuid(), lang });
export const BriefingBody = z.object({ lang });
export const QuestionBody = z.object({ question: line(200) });
export const DecideBody = z.object({ approve: z.boolean() });
export const FeedbackBody = z.object({ about: line(80), words: line(500), consent: z.literal(true) });
/** Reads any of our own IDs from an address. */
export const itemId = (id: string) => z.uuid().parse(id);
