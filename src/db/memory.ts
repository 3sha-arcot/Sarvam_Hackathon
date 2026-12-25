import type { Snapshot } from "@/core/changes";
import { canStillStart } from "./clock";
import type { SavedCall, Store } from "./store";

type Data = { sessions: Map<string, Snapshot & { createdAt: string }>; calls: Map<string, SavedCall & { ipHash: string | null }> };

// Kept on globalThis, because Next.js reloads this file whenever the code changes.
const kept = globalThis as typeof globalThis & { kalPakkaMemory?: Data };
const data = (): Data => (kept.kalPakkaMemory ??= { sessions: new Map(), calls: new Map() });

function must(id: string): Snapshot {
  const found = data().sessions.get(id);
  if (!found) throw new Error("No such session.");
  return found;
}

/** For tests, and for working without a database. It behaves like the Supabase one. */
export const memoryStore: Store = {
  async createSession(id, kind, today) {
    data().sessions.set(id, { createdAt: new Date().toISOString(), today, kind, contacts: [], tasks: [], promises: [] });
  },
  async deleteSessionsBefore(cutoff) {
    for (const [id, session] of data().sessions) {
      if (session.createdAt < cutoff) data().sessions.delete(id);
    }
    for (const [id, call] of data().calls) {
      if (!data().sessions.has(call.sessionId)) data().calls.delete(id);
    }
  },
  async setToday(id, today) { must(id).today = today; },
  async load(id) {
    const found = data().sessions.get(id);
    return found ? structuredClone(found) : null;
  },
  async apply(id, changes) {
    const s = must(id);
    for (const c of structuredClone(changes)) {
      if (c.do === "add_contact") s.contacts.push(c.contact);
      if (c.do === "add_task") s.tasks.push(c.task);
      if (c.do === "add_promise") s.promises.push(c.promise);
      if (c.do === "opt_out") s.contacts.find((x) => x.id === c.contactId)!.doNotCall = true;
      if (c.do === "set_task") Object.assign(s.tasks.find((x) => x.id === c.id)!, c.set);
      if (c.do === "judge_promise") s.promises.find((x) => x.id === c.id)!.kept = c.kept;
    }
  },
  async countCall(taskId, calls, today) {
    const task = [...data().sessions.values()].flatMap((s) => s.tasks).find((t) => t.id === taskId);
    if (!task || task.calls !== calls || task.lastCall === today) return false;
    task.calls += 1;
    task.lastCall = today;
    return true;
  },
  async addCall({ id, sessionId, taskId, mode, type, ipHash, minutes }) {
    data().calls.set(id, {
      id, sessionId, taskId, mode, type, ipHash, minutes, urlIssued: false, turns: [], interactionId: null,
      result: null, createdAt: new Date().toISOString(), endedAt: null,
    });
  },
  async loadCall(sessionId, id) {
    const found = data().calls.get(id);
    return found?.sessionId === sessionId ? structuredClone(found) : null;
  },
  async setCall(id, edit, onlyIf = {}) {
    const call = data().calls.get(id);
    if (!call) return false;
    if (onlyIf.ended !== undefined && onlyIf.ended !== (call.endedAt !== null)) return false;
    if (onlyIf.urlIssued !== undefined && onlyIf.urlIssued !== call.urlIssued) return false;
    if (onlyIf.outcome !== undefined && onlyIf.outcome !== call.result?.outcome) return false;
    Object.assign(call, structuredClone(edit));
    return true;
  },
  async deleteCall(id) { data().calls.delete(id); },
  async minutesSince(isoTime, scope) {
    return [...data().calls.values()]
      .filter((c) => !scope || ("sessionId" in scope ? c.sessionId === scope.sessionId : c.ipHash === scope.ipHash))
      .filter((c) => c.createdAt >= isoTime && (c.urlIssued || c.createdAt > canStillStart()))
      .reduce((sum, c) => sum + c.minutes, 0);
  },
};
