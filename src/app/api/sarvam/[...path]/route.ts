import type { NextRequest } from "next/server";
import { isLive, requestSignedUrl } from "@/voice/sarvam";

const fail = (status: number, error: string) => Response.json({ error }, { status });

/**
 * The voice SDK asks for /api/sarvam/{callId}/orgs/_/workspaces/_/apps/_/url.
 * We ignore everything except the call ID and fill in our own settings.
 *
 * Until card B2 checks for a reserved call, the only call ID is "practice".
 * While it is, anyone who can open the site can spend credits if SARVAM_FAKE=0.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/sarvam/[...path]">) {
  const [callId, ...rest] = (await ctx.params).path;
  if (rest.join("/") !== "orgs/_/workspaces/_/apps/_/url") return fail(404, "Not found.");
  if (callId !== "practice") return fail(403, "This call wasn't booked.");
  if (req.headers.get("sec-fetch-site") !== "same-origin") return fail(403, "Not allowed.");
  if (!isLive()) return fail(503, "Voice calls are off right now. You can type instead.");

  try {
    const res = await requestSignedUrl();
    if (!res.ok) {
      console.error("Sarvam refused to start a call:", res.status);
      return fail(res.status === 429 ? 429 : 502, "The call couldn't start. You can type instead.");
    }
    const { url, reference_id } = await res.json();
    return Response.json({ url, reference_id }, { headers: { "cache-control": "no-store" } });
  } catch (err) {
    console.error("Starting a call failed:", err instanceof Error ? err.message : "unknown error");
    return fail(502, "The call couldn't start. You can type instead.");
  }
}
