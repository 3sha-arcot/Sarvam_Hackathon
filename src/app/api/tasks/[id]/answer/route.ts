import type { NextRequest } from "next/server";
import { answerTask } from "@/db/apply";
import { AnswerBody, taskId } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";

export const POST = (req: NextRequest, ctx: RouteContext<"/api/tasks/[id]/answer">) => answer(async () => {
  const { id } = await getSession(req);
  const task = taskId((await ctx.params).id);
  const { text, draftId } = AnswerBody.parse(await req.json());
  return answerTask(id, task, text, draftId);
});
