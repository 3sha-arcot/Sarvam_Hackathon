import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { questionParts } from "@/understand/parts";

const Body = z.strictObject({ taskId: z.uuid() });

/** Splits a long question into two or three small ones, in the asker's own words. Nothing is saved. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { taskId } = Body.parse(await req.json());
  const task = findTask(await getSnapshot(who.sessionId), taskId);
  if (task.owner !== "you" || task.status !== "open") throw new UserError(409, "That task isn't waiting for your answer.");
  return paid(who, "read", 1, () => questionParts(task.question ?? task.title))
    .catch((err) => { throw explain(err, "You can still write your own answer."); });
});
