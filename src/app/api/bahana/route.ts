import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer, UserError } from "@/db/errors";
import { getSession } from "@/db/session";
import { saveBahana } from "@/understand/bahana-store";

const REPLY_TYPES = ["firm", "vague", "blocked", "done", "refused", "opt_out"] as const;

const BahanaBody = z.strictObject({
  words: z.string().trim().min(1, "Say what excuse you want to save.").max(500, "Please keep that under 500 characters."),
  label: z.enum(REPLY_TYPES).nullable(),
  consent: z.boolean(),
});

/** Saves an opted-in game excuse as plain text only. Never saves audio, names or anything without consent: true. */
export const POST = (req: NextRequest) => answer(async () => {
  await getSession(req);

  const contentType = req.headers.get("content-type") ?? "";
  if (contentType && !contentType.includes("application/json")) {
    throw new UserError(415, "Excuses can only be saved as text.");
  }

  const parsed = BahanaBody.parse(await req.json());
  if (!parsed.consent) {
    throw new UserError(400, "We only save your words if you say yes.");
  }

  await saveBahana({ words: parsed.words, label: parsed.label, consent: true });
  return { ok: true as const };
});
