import type { NextRequest } from "next/server";
import { markDone } from "@/db/apply";
import { DoneBody, taskId } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";

export const POST = (req: NextRequest, ctx: RouteContext<"/api/tasks/[id]/done">) => answer(async () => {
  const { id } = await getSession(req);
  const task = taskId((await ctx.params).id);
  return markDone(id, task, DoneBody.parse(await req.json()).done);
});
