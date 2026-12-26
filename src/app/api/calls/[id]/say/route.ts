import type { NextRequest } from "next/server";
import type { Turn } from "@/contracts/types";
import { getOpenCall, saveTurns } from "@/db/calls";
import { answer, UserError } from "@/db/errors";
import { getSession } from "@/db/session";
import { callId, SayBody } from "@/voice/bodies";
import { textLimit } from "@/voice/limits";
import { isLive } from "@/voice/sarvam";
import { fakeReply, nextReply, openingLine } from "@/voice/text-agent";

/** The agent's next typed line. Our server keeps the conversation, so nobody can rewrite it later. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/say">) => answer(async () => {
  const { id, kind } = await getSession(req);
  const { text, turns: heard } = SayBody.parse(await req.json());
  const call = await getOpenCall(id, callId((await ctx.params).id));
  const before: Turn[] = call.turns.length > 0 ? call.turns
    : call.urlIssued && heard?.length ? heard // the voice call dropped, so carry on from there
    : [{ who: "agent", text: openingLine(call.variables) }];
  const turns: Turn[] = [...before, { who: "contact", text }];
  const maxTurns = textLimit(kind === "game" ? "game" : "story");
  const contactTurns = turns.filter((t) => t.who === "contact").length;
  if (contactTurns > maxTurns) {
    throw new UserError(409, "That's the end of this chat. Finish it to see what changed.");
  }

  const game = kind === "game";
  const next = isLive() ? await nextReply(call.variables, turns, { game }).catch((err) => {
    console.error("The text agent failed:", err instanceof Error ? err.message : "unknown error");
    throw new UserError(502, "The agent didn't answer. Please try again.");
  }) : fakeReply(turns, { game, variables: call.variables });
  const result = contactTurns >= maxTurns ? { ...next, ended: true } : next;
  await saveTurns(call, [...turns, { who: "agent", text: result.reply }]);
  return result;
});
