import type { NextRequest } from "next/server";
import { getOpenCall } from "@/db/calls";
import { getVisitor } from "@/db/session";
import { requireExtras } from "@/db/store";
import { answer, UserError } from "@/db/errors";
import { explain, paid } from "@/db/usage";
import { toLang } from "@/core/languages";
import { transcribe } from "@/understand/transcribe";
import { readWav, writeWav } from "@/understand/wav";
import { callId } from "@/voice/bodies";
import { textLimit } from "@/voice/limits";
import { isLive } from "@/voice/sarvam";

const MAX_BYTES = 29 * 16000 * 2 + 44;

/** Draft only. The user reviews the transcript and sends it through the existing /say route. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/listen">) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const call = await getOpenCall(who.id, callId((await ctx.params).id));
  const max = textLimit(who.kind === "game" ? "game" : "story");
  if (call.turns.filter((t) => t.who === "contact").length >= max) throw new UserError(409, "This chat is over.");
  if (Number(req.headers.get("content-length")) > MAX_BYTES + 4096) throw new UserError(413, "Try a shorter reply.");
  const form = await req.formData().catch(() => { throw new UserError(400, "Please record a reply."); });
  const audio = form.get("audio");
  if (form.get("consent") !== "yes" || !(audio instanceof Blob) || audio.type !== "audio/wav" || audio.size > MAX_BYTES) {
    throw new UserError(400, "Please record a short WAV reply and approve transcription.");
  }
  const bytes = await audio.arrayBuffer();
  const sound = await Promise.resolve().then(() => readWav(bytes)).catch(() => null);
  if (!sound || sound.rate !== 16000 || sound.samples.length < 3200 || !sound.samples.some((s) => Math.abs(s) > 32)) {
    throw new UserError(422, "No clear speech. Record again or type.");
  }
  const language = toLang(call.variables.language ?? "hi-IN");
  if (!language) throw new UserError(400, "Choose a supported language.");
  // Re-encode the mono samples to discard any unrelated chunks and browser metadata.
  const result = await paid(who, "saaras", 1, () =>
    transcribe(writeWav(sound), { language, ownLetters: true })).catch((e) => { throw explain(e, "Type instead."); });
  if (!result.text.trim() || result.text.length > 500) throw new UserError(422, "Try a shorter reply or type.");
  return { text: result.text, language, detectedLanguage: result.detectedLanguage, sample: !isLive() };
});
