import type { NextRequest } from "next/server";
import { toLang } from "@/core/languages";
import { answer, UserError } from "@/db/errors";
import { openLink } from "@/db/replies";
import { ownSite, visitorIp } from "@/db/session";
import { explain, paid } from "@/db/usage";
import { transcribe } from "@/understand/transcribe";
import { recording } from "@/voice/recording";
import { isLive } from "@/voice/sarvam";

/** Turns their voice note into words, for them to read before they send it. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/reply/[token]/listen">) => answer(async () => {
  ownSite(req);
  const { sessionId, view } = await openLink((await ctx.params).token);
  const language = toLang(view.language);
  if (!language) throw new UserError(400, "Please type instead.");
  const clip = await recording(req);
  const result = await paid({ sessionId, ip: visitorIp(req) }, "saaras", 1, () =>
    transcribe(clip, { language, ownLetters: true })).catch((e) => { throw explain(e, "Type instead."); });
  if (!result.text.trim() || result.text.length > 500) throw new UserError(422, "Try a shorter reply or type.");
  return { text: result.text, language, detectedLanguage: result.detectedLanguage, sample: !isLive() };
});
