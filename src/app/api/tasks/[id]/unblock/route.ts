import type { NextRequest } from "next/server";
import { unblockTask } from "@/db/apply";
import { taskId } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";

/** The user decided that this task goes ahead, when nobody else could. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/tasks/[id]/unblock">) => answer(async () => {
  const { id } = await getSession(req);
  return unblockTask(id, taskId((await ctx.params).id));
});
