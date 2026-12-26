import "server-only";
import type { TaskEvent } from "@/contracts/extras";
import type { Snapshot } from "@/core/changes";
import { add, all } from "./items";
import type { Write } from "./store";

export type Note = Omit<TaskEvent, "id" | "taskId" | "at" | "storyDay">;

/** One line of history, to save together with the change it describes. If the change fails, there is no line either. */
export const note = (s: Snapshot, taskId: string, n: Partial<Note> & Pick<Note, "type">): Write =>
  add("event", {
    actor: "you", quote: null, language: null, detail: null, evidence: [], callId: null, storyDay: s.today, ...n,
  }, { taskId });

/** What happened to one task, oldest first. Promises from before history was kept are shown too. */
export async function historyOf(sessionId: string, s: Snapshot, taskId: string): Promise<TaskEvent[]> {
  const events = (await all(sessionId, "event", { taskId }))
    .map((e): TaskEvent => ({ id: e.id, taskId, at: e.createdAt, ...e.data }));
  const quoted = new Set(events.map((e) => e.quote));
  const earlier = s.promises.filter((p) => p.taskId === taskId && !quoted.has(p.words)).map((p): TaskEvent => ({
    id: p.id, taskId, type: "promise_made", actor: "them", storyDay: p.saidOn, at: "", quote: p.words, language: null,
    detail: p.due ? null : "They gave no clear day.", evidence: [], callId: null,
  }));
  return [...earlier, ...events];
}
