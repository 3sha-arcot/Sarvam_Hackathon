import "server-only";
import type { CallResult, Turn, Understanding } from "@/contracts/types";
import { toLang } from "@/core/languages";
import { applyReply } from "./apply";
import { indianMidnight, minutesSince, START_WITHIN_MINUTES } from "./clock";
import { UserError } from "./errors";
import { callVariables, RESERVED_MINUTES } from "./limits";
import { bookedLanguage } from "./preferences";
import { findTask, getSnapshot, getState } from "./state";
import type { Note } from "./timeline";
import { store, type CallEdit, type SavedCall } from "./store";

const TYPED_MESSAGES = 12;

const over = () => new UserError(409, "That call is already over.");

/** One of this visitor's own calls, with the variables the agent was given. */
export async function getCall(sessionId: string, callId: string):
  Promise<SavedCall & { variables: Record<string, string> }> {
  const [s, call] = await Promise.all([getSnapshot(sessionId), store().loadCall(sessionId, callId)]);
  if (!call) throw new UserError(404, "We couldn't find that call.");
  const task = findTask(s, call.taskId);
  return { ...call, variables: callVariables(s, task, call.type, await bookedLanguage(sessionId, callId, task.contactId)) };
}

/** For the next typed line. Refuses a call that is over, or a chat that has gone on too long. */
export async function getOpenCall(sessionId: string, callId: string) {
  const call = await getCall(sessionId, callId);
  if (call.endedAt) throw over();
  if (call.turns.filter((t) => t.who === "contact").length >= TYPED_MESSAGES) {
    throw new UserError(409, "This chat has gone on long enough. Please end it.");
  }
  return call;
}

/** Takes the call from `getOpenCall`, so it can't be somebody else's. */
export async function saveTurns(call: SavedCall, turns: Turn[]): Promise<void> {
  if (!(await store().setCall(call.id, { turns }, { ended: false }))) throw over();
}

/** Call this just before asking Sarvam for a signed URL. It works once per booked voice call. */
export async function claimVoice(sessionId: string, callId: string): Promise<void> {
  const call = await store().loadCall(sessionId, callId);
  const allowed = call?.mode === "voice" && call.createdAt >= indianMidnight() &&
    minutesSince(call.createdAt) < START_WITHIN_MINUTES &&
    (await store().setCall(callId, { urlIssued: true }, { ended: false, urlIssued: false }));
  if (!allowed) throw new UserError(403, "This call wasn't booked.");
}

const again = () => new UserError(409, "That call is still being saved. Please try again.");

const saved = async (call: SavedCall, result: NonNullable<SavedCall["result"]>): Promise<CallResult> =>
  ({ callId: call.id, ...result, state: await getState(call.sessionId) });

/** Applies what was said. If that fails, `undo` lets them try again. */
async function settle(call: SavedCall, understanding: Understanding, undo: CallEdit, from: Partial<Note> = {}): Promise<CallResult> {
  const { state, ...decided } = await applyReply(call.sessionId, call.taskId, understanding, from)
    .catch(async (err) => {
      await store().setCall(call.id, undo);
      throw err;
    });
  const result = { understanding, ...decided };
  await store().setCall(call.id, { result });
  return { callId: call.id, ...result, state };
}

/** Ends a call and applies what they said, once. Sending it again returns the first result. */
export async function finishCall(sessionId: string, callId: string,
  said: { turns: Turn[]; interactionId?: string | null; understanding: Understanding; detail?: string }): Promise<CallResult> {
  const call = await getCall(sessionId, callId);
  const language = toLang(call.variables.language) ?? "hi-IN";
  if (call.result) return saved(call, call.result);
  // Voice time runs from the booking, by our own clock, because the browser could lie about it.
  const minutes = call.urlIssued
    ? Math.min(RESERVED_MINUTES, Math.max(1, Math.ceil(minutesSince(call.createdAt)))) : 0;
  const mine = await store().setCall(callId, {
    turns: said.turns, interactionId: said.interactionId ?? null, minutes, endedAt: new Date().toISOString(),
  }, { ended: false, urlIssued: call.urlIssued });
  if (!mine) throw again();
  return settle(call, said.understanding, { endedAt: null },
    { language, callId: call.mode === "voice" && said.interactionId ? call.id : null, ...(said.detail && { detail: said.detail }) });
}

/** The user checked what we understood. Works once, and only if we asked them to check. */
export async function confirmCall(sessionId: string, callId: string, corrected: Understanding):
  Promise<CallResult> {
  const call = await getCall(sessionId, callId);
  if (!call.result) throw new UserError(409, "That call isn't finished yet.");
  if (call.result.outcome !== "check_with_you") return saved(call, call.result);
  // Any other outcome shuts the door behind us. The real one replaces it a moment later.
  const mine = await store().setCall(callId, { result: { ...call.result, outcome: "try_again_later" } },
    { outcome: "check_with_you" });
  if (!mine) throw again();
  return settle(call, { ...corrected, p: 1, stuckP: 1 }, { result: call.result },
    { type: "corrected", actor: "you", callId: call.interactionId ? call.id : null, detail: "You told us what they meant." }); // a person said so
}
