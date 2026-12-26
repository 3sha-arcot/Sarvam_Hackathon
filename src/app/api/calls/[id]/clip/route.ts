import type { NextRequest } from "next/server";
import type { Artifact } from "@/contracts/extras";
import { toLang } from "@/core/languages";
import { getCall } from "@/db/calls";
import { answer, UserError } from "@/db/errors";
import { add, byKey, commit, hash, newId } from "@/db/items";
import { getVisitor } from "@/db/session";
import { requireExtras, store } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { callId } from "@/voice/bodies";
import { clipOf, NotReady } from "@/voice/clip";

/** The few seconds of a voice call with the words we saved. Made once, only when you ask. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/clip">) => answer(async (): Promise<Artifact> => {
  const who = await getVisitor(req);
  requireExtras();
  const call = await getCall(who.sessionId, callId((await ctx.params).id));
  const quote = call.result?.understanding.quote;
  if (call.mode !== "voice" || !call.interactionId || !quote) throw new UserError(409, "There is no recording of this one.");
  const language = toLang(call.variables.language) ?? "hi-IN";
  const key = await hash("clip", call.id, quote);
  const show = (id: string): Artifact => ({ id, kind: "audio", language, text: quote, sample: false, url: `/api/media/audio/${id}` });
  const kept = await byKey(who.sessionId, "artifact", key);
  if (kept) return show(kept.id);
  const bytes = await paid(who, "clip", 1, () => clipOf(call.interactionId!, quote, language))
    .catch((err) => {
      if (err instanceof NotReady) throw new UserError(409, "The recording isn't ready yet. It takes a couple of minutes after a call. The quote is here to read.");
      throw explain(err, "The quote is still here to read.");
    });
  if (!bytes) throw new UserError(404, "We couldn't find the exact moment in the recording, so we won't guess. The quote is still here to read.");
  const id = newId();
  await store().putFile(who.sessionId, { id, mime: "audio/wav", bytes });
  await commit(who.sessionId, [], [add("artifact", { kind: "audio", language, text: quote, sample: false }, { id, key, taskId: call.taskId })]);
  return show(id);
});
