import type { NextRequest } from "next/server";
import { claimVoice, getCall } from "@/db/calls";
import { answer, UserError } from "@/db/errors";
import { getSession } from "@/db/session";
import { callId } from "@/voice/bodies";
import { isLive, requestSignedUrl } from "@/voice/sarvam";

const NO_START = "The call couldn't start. You can type instead.";

/**
 * The voice SDK asks for /api/sarvam/{callId}/orgs/_/workspaces/_/apps/_/url.
 * We ignore everything except the call ID and fill in our own settings.
 * Each booked call gets one address. "practice" works only on a developer's computer.
 */
export const GET = (req: NextRequest, ctx: RouteContext<"/api/sarvam/[...path]">) => answer(async () => {
  const [id, ...rest] = (await ctx.params).path;
  if (rest.join("/") !== "orgs/_/workspaces/_/apps/_/url") throw new UserError(404, "Not found.");
  if (req.headers.get("sec-fetch-site") !== "same-origin") throw new UserError(403, "Not allowed.");
  if (!isLive()) throw new UserError(503, "Voice calls are off right now. You can type instead.");
  let lang: string | undefined;
  if (id !== "practice" || process.env.NODE_ENV === "production") {
    const session = await getSession(req);
    await claimVoice(session.id, callId(id));
    lang = (await getCall(session.id, id)).variables.language;
  }

  const res = await requestSignedUrl(lang).catch((err) => {
    console.error("Starting a call failed:", err instanceof Error ? err.message : "unknown error");
    throw new UserError(502, NO_START);
  });
  if (!res.ok) {
    console.error("Sarvam refused to start a call:", res.status);
    throw new UserError(res.status === 429 ? 429 : 502, NO_START);
  }
  const { url, reference_id } = await res.json();
  return { url, reference_id };
});
