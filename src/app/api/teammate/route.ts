import type { NextRequest } from "next/server";
import { answer, UserError } from "@/db/errors";
import { hash } from "@/db/items";
import { startJob } from "@/db/jobs";
import { getSession, getVisitor } from "@/db/session";
import { getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { boardIs, latestPlan } from "@/db/teammate";
import { teammateReady } from "@/understand/teammate";
import { isLive } from "@/voice/sarvam";

/** The last plan, with the drafts you haven't decided about. */
export const GET = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  requireExtras();
  return { latest: await latestPlan(id) };
});

/** Asks the hosted teammate for a plan. It can only read this board. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const s = await getSnapshot(who.sessionId);
  if (isLive() && !teammateReady()) throw new UserError(503, "The hosted teammate isn't set up here yet. Your board already shows what to do next.");
  if (!s.tasks.some((t) => t.status === "open")) throw new UserError(409, "There is nothing open to plan.");
  return startJob(who, { kind: "teammate", options: { about: await hash(boardIs(s)) } });
});
