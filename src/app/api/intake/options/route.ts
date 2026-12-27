import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { suggestOptions } from "@/understand/options";

const Body = z.strictObject({ taskId: z.uuid() });

/** Two answers to start from. They only fill your text box: nothing is saved, and only you can send. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { taskId } = Body.parse(await req.json());
  const task = findTask(await getSnapshot(who.sessionId), taskId);
  if (task.owner !== "you" || task.status !== "open") throw new UserError(409, "That task isn't waiting for your answer.");
  return paid(who, "read", 1, () => suggestOptions(task.question ?? task.title, task.title))
    .catch((err) => { throw explain(err, "You can still write your own answer."); });
});
