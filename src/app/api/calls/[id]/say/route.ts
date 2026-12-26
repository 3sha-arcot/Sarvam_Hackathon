import type { NextRequest } from "next/server";
import type { Turn } from "@/contracts/types";
import { getOpenCall, saveTurns } from "@/db/calls";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { callId, SayBody } from "@/voice/bodies";
import { textLimit } from "@/voice/limits";
import { chat } from "@/voice/chat";
import { openingLine } from "@/voice/text-agent";

/** The agent's next typed line. Our server keeps the conversation, so nobody can rewrite it later. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/calls/[id]/say">) => answer(async () => {
  const who = await getVisitor(req);
  const { id, kind } = who;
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

  const next = await chat(who, call.variables, turns, kind === "game").catch((err) => {
    if (err instanceof UserError) throw err;
    throw new UserError(502, "The agent didn't answer. Please try again.");
  });
  const result = contactTurns >= maxTurns ? { ...next, ended: true } : next;
  await saveTurns(call, [...turns, { who: "agent", text: result.reply }]);
  return result;
});
