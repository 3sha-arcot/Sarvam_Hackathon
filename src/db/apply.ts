import "server-only";
import { toLang } from "@/core/languages";
import type { AppState, LinkProposal, Outcome, Task, TaskDraft, Understanding } from "@/contracts/types";
import {
  answerChanges, doneChanges, draftChanges, linkChanges, replyChanges, unblockChanges, type Change,
} from "@/core/changes";
import type { EventType } from "@/contracts/extras";
import { UserError } from "./errors";
import { commit, edit, one, stale, taskIs } from "./items";
import { findTask, getSnapshot, getState } from "./state";
import { store, type Write } from "./store";
import { note, type Note } from "./timeline";

const newId = () => crypto.randomUUID();
const closed = () => new UserError(409, "That task is already finished.");

/** Saves a decision and its history together. `based` are the tasks it was based on: if one changed, nothing is saved. */
async function save(sessionId: string, changes: Change[], writes: Write[] = [], based: Task[] = []): Promise<AppState> {
  await commit(sessionId, changes, writes, based);
  return getState(sessionId);
}

const AFTER_CALL: Record<Outcome, [EventType, string]> = {
  save_new_date: ["promise_made", "They promised a new day."],
  ask_who_is_blocking: ["call_finished", "They can't go on until someone else does something."],
  confirm_with_you: ["call_finished", "They say it's done. That still needs your yes."],
  tell_you: ["stopped", "They won't do this work."],
  try_again_later: ["call_finished", "They gave no clear day."],
  never_call_again: ["opted_out", "They asked us not to call again. Every task with them is stopped."],
  check_with_you: ["check_needed", "We weren't sure what they meant, so nothing changed."],
};

/** Turns what they said into what happens next. Plain code decides, never the model. */
export async function applyReply(sessionId: string, taskId: string, u: Understanding, from: Partial<Note> = {}):
  Promise<{ outcome: Outcome; proposal: LinkProposal | null; state: AppState }> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  // Someone can finish a task while the call is still going. An opt-out counts even then.
  if (task.status !== "open" && u.reply !== "opt_out") throw closed();
  const { outcome, proposal, changes } = replyChanges(s, task, u, newId);
  const [type, detail] = AFTER_CALL[outcome];
  const event = note(s, task.id, { type, actor: "them", quote: u.quote || null, detail, ...from });
  // An opt-out is saved whatever else changed.
  return { outcome, proposal, state: await save(sessionId, changes, [event], u.reply === "opt_out" ? [] : [task]) };
}

export async function markDone(sessionId: string, taskId: string, done: boolean): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  if (task.status === "done" && done) return getState(sessionId); // tapped twice
  if (task.status !== "open") throw closed();
  const event = note(s, task.id, done
    ? { type: "done_confirmed", detail: "You said it's done." }
    : { type: "promise_broken", detail: task.due ? "You said it isn't done, so that promise was missed." : "You said it isn't done." });
  return save(sessionId, doneChanges(s, task, done), [event], [task]);
}

/** `draftId` is a draft you reviewed. It's marked as used, and only if the question is still the same. */
export async function answerTask(sessionId: string, taskId: string, text: string, draftId?: string): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  if (task.owner !== "you") throw new UserError(409, "That task isn't waiting for you.");
  if (task.status !== "open") throw closed();
  const draft = draftId ? await one(sessionId, "proposal", draftId) : null;
  if (draft && (draft.state !== "pending" || draft.taskId !== task.id || draft.data.taskIs !== taskIs(task))) throw stale();
  const event = note(s, task.id, { type: "answer_approved", quote: text, detail: "You approved this answer." });
  return save(sessionId, answerChanges(s, task, text),
    [event, ...(draft ? [edit(draft, { state: "approved" })] : [])], [task]);
}

/** The user says who goes first in a loop, or that work we can't call about is finished. */
export async function unblockTask(sessionId: string, taskId: string): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const changes = unblockChanges(s, findTask(s, taskId));
  if (!changes) throw new UserError(409, "That task doesn't need you to decide anything.");
  const event = note(s, taskId, { type: "unblocked", detail: "You said this one can go ahead." });
  return save(sessionId, changes, [event], [findTask(s, taskId)]);
}

export async function linkTask(sessionId: string, p: LinkProposal): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, p.forTaskId);
  if (task.status !== "open") throw closed();
  const changes = linkChanges(s, task, p, newId);
  const added = changes.find((c) => c.do === "add_task");
  const detail = `You agreed that this waits for ${p.owner === "you" ? "you" : p.contactName ?? p.title}: ${p.title}.`;
  return save(sessionId, changes, changes.length === 0 ? [] : [
    note(s, task.id, { type: "blocker_linked", detail }),
    ...(added?.do === "add_task" ? [note(s, added.task.id, { type: "task_added", detail: `${task.title} is waiting for it.` })] : []),
  ], [task]);
}

/** `accepted` saves what else belongs to the new task, such as the page it came from. */
export async function addTask(sessionId: string, d: TaskDraft,
  accepted: (taskId: string) => { from?: Partial<Note>; writes?: Write[] } = () => ({})): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  if (d.saidOn > s.today) throw new UserError(400, "They can't have said that in the future.");
  if (d.due !== null && d.due < d.saidOn) {
    throw new UserError(400, "The promised day is before the day they said it.");
  }
  const contact = s.contacts.find((c) => c.name.toLowerCase() === d.contactName?.trim().toLowerCase());
  if (contact?.doNotCall) {
    throw new UserError(409, `${contact.name} asked us not to call again, so we can't chase this one.`);
  }
  const changes = draftChanges(s, d, newId);
  const taskId = changes.flatMap((c) => (c.do === "add_task" ? [c.task.id] : []))[0];
  const { from, writes = [] } = accepted(taskId);
  return save(sessionId, changes, [
    note(s, taskId, { type: "task_added", quote: d.localizedEvidence?.originalText ?? (d.words || null),
      ...(d.localizedEvidence && { localizedEvidence: d.localizedEvidence, language: toLang(d.localizedEvidence.originalLocale) }),
      detail: d.due ? "You checked this promise and saved it." : "You saved this. No day was promised.", ...from }),
    ...writes,
  ]);
}

/** The time jump. It only goes forward. */
export async function jumpTo(sessionId: string, date: string): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  if (s.kind === "own") throw new UserError(400, "Your own board follows the real calendar.");
  if (date < s.today) throw new UserError(400, "You can only jump forward.");
  await store().setToday(sessionId, date);
  return getState(sessionId);
}
