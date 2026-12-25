import "server-only";
import type { AppState, LinkProposal, Outcome, TaskDraft, Understanding } from "@/contracts/types";
import {
  answerChanges, doneChanges, draftChanges, linkChanges, replyChanges, unblockChanges, type Change,
} from "@/core/changes";
import { UserError } from "./errors";
import { findTask, getSnapshot, getState } from "./state";
import { store } from "./store";

const newId = () => crypto.randomUUID();
const closed = () => new UserError(409, "That task is already finished.");

async function save(sessionId: string, changes: Change[]): Promise<AppState> {
  if (changes.length) await store().apply(sessionId, changes);
  return getState(sessionId);
}

/** Turns what they said into what happens next. Plain code decides, never the model. */
export async function applyReply(sessionId: string, taskId: string, u: Understanding):
  Promise<{ outcome: Outcome; proposal: LinkProposal | null; state: AppState }> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  // Someone can finish a task while the call is still going. An opt-out counts even then.
  if (task.status !== "open" && u.reply !== "opt_out") throw closed();
  const { outcome, proposal, changes } = replyChanges(s, task, u, newId);
  return { outcome, proposal, state: await save(sessionId, changes) };
}

export async function markDone(sessionId: string, taskId: string, done: boolean): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  if (task.status === "done" && done) return getState(sessionId); // tapped twice
  if (task.status !== "open") throw closed();
  return save(sessionId, doneChanges(s, task, done));
}

export async function answerTask(sessionId: string, taskId: string, text: string): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  if (task.owner !== "you") throw new UserError(409, "That task isn't waiting for you.");
  if (task.status !== "open") throw closed();
  return save(sessionId, answerChanges(s, task, text));
}

/** The user says who goes first in a loop, or that work we can't call about is finished. */
export async function unblockTask(sessionId: string, taskId: string): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const changes = unblockChanges(s, findTask(s, taskId));
  if (!changes) throw new UserError(409, "That task doesn't need you to decide anything.");
  return save(sessionId, changes);
}

export async function linkTask(sessionId: string, p: LinkProposal): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, p.forTaskId);
  if (task.status !== "open") throw closed();
  return save(sessionId, linkChanges(s, task, p, newId));
}

export async function addTask(sessionId: string, d: TaskDraft): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  if (d.saidOn > s.today) throw new UserError(400, "They can't have said that in the future.");
  if (d.due !== null && d.due < d.saidOn) {
    throw new UserError(400, "The promised day is before the day they said it.");
  }
  const contact = s.contacts.find((c) => c.name.toLowerCase() === d.contactName?.trim().toLowerCase());
  if (contact?.doNotCall) {
    throw new UserError(409, `${contact.name} asked us not to call again, so we can't chase this one.`);
  }
  return save(sessionId, draftChanges(s, d, newId));
}

/** The time jump. It only goes forward. */
export async function jumpTo(sessionId: string, date: string): Promise<AppState> {
  const s = await getSnapshot(sessionId);
  if (date < s.today) throw new UserError(400, "You can only jump forward.");
  await store().setToday(sessionId, date);
  return getState(sessionId);
}
