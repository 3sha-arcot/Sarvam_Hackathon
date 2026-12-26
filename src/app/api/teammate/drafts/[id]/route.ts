import type { NextRequest } from "next/server";
import { DecideBody, itemId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { commit, edit, one, stale, taskIs } from "@/db/items";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { note } from "@/db/timeline";

/** You keep or drop a draft. Keeping one sends nothing: an answer still goes through /api/tasks/[id]/answer. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/teammate/drafts/[id]">) => answer(async () => {
  const { id } = await getVisitor(req);
  const { approve } = DecideBody.parse(await req.json());
  const draft = await one(id, "proposal", itemId((await ctx.params).id));
  if (draft.state !== "pending") return { state: draft.state };
  if (approve && draft.data.kind === "answer") throw new UserError(409, "Check the answer on the task, then send it from there.");
  const s = await getSnapshot(id);
  const task = findTask(s, draft.taskId!);
  if (approve && taskIs(task) !== draft.data.taskIs) throw stale();
  const state = approve ? "approved" : "rejected";
  await commit(id, [], [
    edit(draft, { state }), ...(approve ? [note(s, task.id, { type: "file_made", detail: "You kept a draft to send yourself." })] : []),
  ], approve ? [task] : []);
  return { state };
});
