import type { NextRequest } from "next/server";
import { confirmCall, getCall } from "@/db/calls";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";
import { callId, ConfirmBody } from "@/voice/bodies";

/** The user corrected what we understood. Their words stay as they were said. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/confirm">) => answer(async () => {
  const { id } = await getSession(req);
  const corrected = ConfirmBody.parse(await req.json());
  const call = await getCall(id, callId((await ctx.params).id));
  return confirmCall(id, call.id, { ...corrected, quote: call.result?.understanding.quote ?? corrected.quote });
});
