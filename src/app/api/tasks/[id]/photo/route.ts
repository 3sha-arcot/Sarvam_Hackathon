import type { NextRequest } from "next/server";
import { taskId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { addFile } from "@/db/inbox";
import { commit, newId } from "@/db/items";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { historyOf, note } from "@/db/timeline";

/** Keeps a photo of the work next to the task, for you to look at. No model sees it, and it never finishes a task. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/tasks/[id]/photo">) => answer(async () => {
  const { id } = await getVisitor(req);
  requireExtras();
  const s = await getSnapshot(id);
  const task = findTask(s, taskId((await ctx.params).id));
  const file = await req.formData().then((f) => f.get("file"), () => null);
  if (!(file instanceof Blob)) throw new UserError(400, "Choose a photo first.");
  const source = await addFile(id, file, /^image\/(png|jpeg)$/, null);
  if (!(await historyOf(id, s, task.id)).some((e) => e.evidence.some((x) => x.sourceId === source.id))) {
    await commit(id, [], [note(s, task.id, { type: "photo_added", detail: "You added a photo of the work. Only you can say it's done.", evidence: [{
      id: newId(), sourceId: source.id, quote: "", language: null, page: null, box: null, startMs: null, endMs: null, speaker: null, exact: true,
    }] })]);
  }
  return historyOf(id, s, task.id);
});
