// What the call routes accept. The types they must match live in src/contracts/types.ts.
import { z } from "zod";
import type { Turn, Understanding } from "@/contracts/types";
import { Day } from "@/understand/day";

const line = (max: number) => z.string().trim().min(1).max(max);
const turns = z.array(z.object({ who: z.enum(["agent", "contact"]), text: line(2000) }) satisfies z.ZodType<Turn>).max(80);

/** `typed` means they chose to type, so no voice minutes are set aside. */
export const CallBody = z.object({ taskId: z.uuid(), typed: z.boolean().default(false) });
/** `turns` is what was said before a voice call dropped. Only the browser heard it. */
export const SayBody = z.object({ text: line(500), turns: turns.optional() });
export const FinishBody = z.object({ interactionId: z.string().max(120).nullish(), turns });

const chance = z.number().min(0).max(1);
export const ConfirmBody = z.object({
  reply: z.enum(["firm", "vague", "blocked", "done", "refused", "opt_out"]), p: chance,
  stuckWith: z.enum(["contact", "another_worker", "supplier", "customer", "unclear"]), stuckP: chance,
  day: Day,
  reason: z.string().max(500).nullable(),
  blockerTitle: line(80).nullable(), blockerContact: line(80).nullable(), question: line(300).nullable(),
  nudgeOk: z.boolean().nullable(), quote: z.string().max(2000),
}) satisfies z.ZodType<Understanding>;

/** Reads a call ID from the address. Anything else can't be one of ours. */
export const callId = (id: string) => z.uuid().parse(id);
