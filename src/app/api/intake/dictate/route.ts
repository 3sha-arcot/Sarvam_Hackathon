import type { NextRequest } from "next/server";
import type { Proposal } from "@/contracts/extras";
import { field, lang, taskId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { add, all, commit, edit, taskIs } from "@/db/items";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { showProposal } from "@/db/teammate";
import { explain, paid } from "@/db/usage";
import { dictate } from "@/understand/dictate";

const MAX_BYTES = 1_200_000; // a little over 30 seconds of 16 kHz WAV

/** Turns your spoken answer into a draft. It can't close the task: only sending the answer yourself does that. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const form = await req.formData().catch(() => { throw new UserError(400, "That couldn't be read."); });
  const s = await getSnapshot(who.sessionId);
  const task = findTask(s, taskId(field(form, "taskId") ?? ""));
  if (task.owner !== "you" || task.status !== "open") throw new UserError(409, "That task isn't waiting for your answer.");
  const language = field(form, "language");
  const audio = form.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) throw new UserError(400, "That recording is empty. Please try again.");
  if (audio.size > MAX_BYTES) throw new UserError(413, "Please keep it under 30 seconds, or type your answer.");

  const words = s.tasks.flatMap((t) => [t.title, t.contactName ?? ""]).filter(Boolean);
  const said = await paid(who, "dictate", 1, () => dictate(audio, {
    question: task.question ?? task.title, words, language: language ? lang.parse(language) : null,
  })).catch((err) => { throw explain(err, "You can type your answer."); });
  if (!said.text) throw new UserError(422, "We couldn't hear any words. Please try again, or type it.");

  const older = (await all(who.sessionId, "proposal", { taskId: task.id })).filter((p) => p.state === "pending" && p.data.kind === "answer");
  const draft = add("proposal", {
    kind: "answer", text: said.text.slice(0, 300), why: said.heard, evidence: [], sample: said.sample, taskIs: taskIs(task),
    warnings: [...said.warnings, ...(said.text.length > 300 ? ["This was long, so we cut it at 300 letters. Check the end."] : [])],
  }, { taskId: task.id, state: "pending" });
  await commit(who.sessionId, [], [...older.map((p) => edit(p, { state: "rejected" })), draft], [task]);
  return { ...showProposal({ ...draft.item, kind: "proposal", key: null, taskId: task.id, state: "pending", version: 1, createdAt: "", data: draft.item.data as never }) } satisfies Proposal;
});
