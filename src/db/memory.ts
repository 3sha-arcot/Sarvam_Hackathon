import type { Snapshot } from "@/core/changes";
import type { NewCall, Store } from "./store";

type Data = { sessions: Map<string, Snapshot>; calls: Map<string, NewCall & { at: string }> };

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
    data().sessions.set(id, { today, kind, contacts: [], tasks: [], promises: [] });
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
  async addCall(call) { data().calls.set(call.id, { ...call, at: new Date().toISOString() }); },
  async setCall(id, edit) { Object.assign(data().calls.get(id)!, edit); },
  async deleteCall(id) { data().calls.delete(id); },
  async minutesSince(isoTime) {
    return [...data().calls.values()].filter((c) => c.at >= isoTime).reduce((sum, c) => sum + c.minutes, 0);
  },
};
