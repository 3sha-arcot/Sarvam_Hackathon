import type { NextRequest } from "next/server";
import { finishCall, getCall } from "@/db/calls";
import { answer, UserError } from "@/db/errors";
import { asksToStop } from "@/core/call-words";
import { paid } from "@/db/usage";
import { isLive } from "@/voice/sarvam";
import { getVisitor } from "@/db/session";
import { toLang } from "@/core/languages";
import { understand } from "@/understand/understand";
import { callId, FinishBody } from "@/voice/bodies";
import { whatWasSaid } from "@/voice/said";

/** Works out what they said, and what it changes. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/finish">) => answer(async () => {
  const who = await getVisitor(req);
  const { id } = who;
  const browser = FinishBody.parse(await req.json());
  const call = await getCall(id, callId((await ctx.params).id));
  const turns = call.result ? call.turns : await whatWasSaid(call, browser);
  const language = toLang(call.variables.language) ?? undefined;
  const read = () => understand({
    task: call.variables.task, lastPromise: call.variables.promise_history || null, turns, today: call.variables.today,
    language,
  });
  const needsTranslation = language && !["hi-IN", "en-IN"].includes(language) && isLive()
    && !turns.some((t) => t.who === "contact" && asksToStop(t.text));
  const units = turns.reduce((n, t) => n + t.text.length, 0) / 1000;
  const understanding = call.result?.understanding ?? await (needsTranslation && units
    ? paid(who, "translate", units, read) : read()).catch((err) => {
    if (err instanceof UserError) throw err;
    console.error("Understanding a call failed:", err instanceof Error ? err.message : "unknown error");
    throw new UserError(502, "We couldn't work out what they said. Please try again.");
  });
  return finishCall(id, call.id, { turns, interactionId: browser.interactionId, understanding });
});
