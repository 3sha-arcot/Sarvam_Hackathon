import type { NextRequest } from "next/server";
import { taskId } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { hasExtras } from "@/db/store";
import { historyOf } from "@/db/timeline";

/** Everything that happened to one task, oldest first. */
export const GET = (req: NextRequest, ctx: RouteContext<"/api/tasks/[id]/history">) => answer(async () => {
  const { id } = await getSession(req);
  const s = await getSnapshot(id);
  const task = findTask(s, taskId((await ctx.params).id));
  return hasExtras() ? historyOf(id, s, task.id) : [];
});
