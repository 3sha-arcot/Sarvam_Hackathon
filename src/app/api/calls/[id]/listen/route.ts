import type { NextRequest } from "next/server";
import { getOpenCall } from "@/db/calls";
import { getVisitor } from "@/db/session";
import { requireExtras } from "@/db/store";
import { answer, UserError } from "@/db/errors";
import { explain, paid } from "@/db/usage";
import { toLang } from "@/core/languages";
import { transcribe } from "@/understand/transcribe";
import { callId } from "@/voice/bodies";
import { textLimit } from "@/voice/limits";
import { recording } from "@/voice/recording";
import { isLive } from "@/voice/sarvam";

/** Draft only. The user reviews the transcript and sends it through the existing /say route. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/listen">) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const call = await getOpenCall(who.id, callId((await ctx.params).id));
  const max = textLimit(who.kind === "game" ? "game" : "story");
  if (call.turns.filter((t) => t.who === "contact").length >= max) throw new UserError(409, "This chat is over.");
  const clip = await recording(req);
  const language = toLang(call.variables.language ?? "hi-IN");
  if (!language) throw new UserError(400, "Choose a supported language.");
  // Re-encode the mono samples to discard any unrelated chunks and browser metadata.
  const result = await paid(who, "saaras", 1, () =>
    transcribe(clip, { language, ownLetters: true })).catch((e) => { throw explain(e, "Type instead."); });
  if (!result.text.trim() || result.text.length > 500) throw new UserError(422, "Try a shorter reply or type.");
  return { text: result.text, language, detectedLanguage: result.detectedLanguage, sample: !isLive() };
});
