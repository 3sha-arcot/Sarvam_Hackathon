import type { Change, Snapshot } from "@/core/changes";
import { canStillStart } from "./clock";
import type { Item, SavedCall, Store, StoredFile, UsageRow } from "./store";

interface Used extends UsageRow { state: string; createdAt: string }
type Data = {
  sessions: Map<string, Snapshot & { createdAt: string; keep?: boolean }>; calls: Map<string, SavedCall & { ipHash: string | null }>;
  items: Map<string, Item[]>; files: Map<string, StoredFile[]>; usage: Used[]; // items and files by session
};

// Kept on globalThis, because Next.js reloads this file whenever the code changes.
const kept = globalThis as typeof globalThis & { kalPakkaMemory?: Data };
const data = (): Data => (kept.kalPakkaMemory ??= { sessions: new Map(), calls: new Map(), items: new Map(), files: new Map(), usage: [] });

function must(id: string): Snapshot {
  const found = data().sessions.get(id);
  if (!found) throw new Error("No such session.");
  return found;
}

/** What Postgres does by itself when a session goes. */
function sweep() {
  for (const [id, call] of data().calls) if (!data().sessions.has(call.sessionId)) data().calls.delete(id);
  for (const kept of [data().items, data().files]) for (const id of kept.keys()) if (!data().sessions.has(id)) kept.delete(id);
}

const itemsOf = (id: string) => data().items.get(id) ?? [];

function applyTo(s: Snapshot, changes: Change[]) {
  for (const c of structuredClone(changes)) {
    if (c.do === "add_contact") s.contacts.push(c.contact);
    if (c.do === "add_task") s.tasks.push(c.task);
    if (c.do === "add_promise") s.promises.push(c.promise);
    if (c.do === "opt_out") s.contacts.find((x) => x.id === c.contactId)!.doNotCall = true;
    if (c.do === "set_task") Object.assign(s.tasks.find((x) => x.id === c.id)!, c.set);
    if (c.do === "judge_promise") s.promises.find((x) => x.id === c.id)!.kept = c.kept;
  }
}

/** For tests, and for working without a database. It behaves like the Supabase one. */
export const memoryStore: Store = {
  async createSession(id, kind, today) {
    data().sessions.set(id, { createdAt: new Date().toISOString(), today, kind, contacts: [], tasks: [], promises: [] });
  },
  async deleteSessionsBefore(cutoff) {
    for (const [id, session] of data().sessions) {
      if (session.createdAt < cutoff && !session.keep) data().sessions.delete(id);
    }
    sweep();
  },
  async keepSession(id) { const found = data().sessions.get(id); if (found) found.keep = true; },
  async setToday(id, today) { must(id).today = today; },
  async load(id) {
    const found = data().sessions.get(id);
    return found ? structuredClone(found) : null;
  },
  async apply(id, changes) { applyTo(must(id), changes); },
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
    const mine = (c: { sessionId: string; ipHash: string | null }) =>
      !scope || ("sessionId" in scope ? c.sessionId === scope.sessionId : c.ipHash === scope.ipHash);
    const deleted = data().usage.filter((u) => u.product === "voice" && u.createdAt >= isoTime && mine(u))
      .reduce((sum, u) => sum + u.units, 0);
    return deleted + [...data().calls.values()].filter(mine)
      .filter((c) => c.createdAt >= isoTime && (c.urlIssued || c.createdAt > canStillStart()))
      .reduce((sum, c) => sum + c.minutes, 0);
  },

  async commit(id, changes, writes, unchanged = []) {
    const s = data().sessions.get(id);
    if (!s) return false;
    const same = unchanged.every((was) => s.tasks.some((t) => t.id === was.id && t.status === was.status &&
      t.due === was.due && t.blockedBy === was.blockedBy && t.answer === was.answer));
    if (!same) return false;
    // Work on a copy, so nothing is half saved.
    const next = structuredClone(itemsOf(id));
    for (const w of structuredClone(writes)) {
      if (w.do === "add") {
        const { key = null, taskId = null, state = "ready", ...rest } = w.item;
        const taken = next.some((i) => i.kind === w.item.kind && (i.id === w.item.id || (key !== null && i.key === key)));
        if (taken && !w.ifNew) return false;
        if (!taken) next.push({ ...rest, key, taskId, state, version: 1, createdAt: new Date().toISOString() });
      } else {
        const at = next.findIndex((i) => i.kind === w.kind && i.id === w.id);
        if (w.do === "drop") { if (at >= 0) next.splice(at, 1); continue; }
        if (at < 0 || next[at].version !== w.version) return false;
        const { state = next[at].state, taskId = next[at].taskId, data: body = next[at].data } = w;
        next[at] = { ...next[at], state, taskId, data: body, version: w.version + 1 };
      }
    }
    // Mirror the room_join_contact trigger, after all version checks have passed.
    for (const w of writes) {
      if (w.do !== "add" || w.item.kind !== "room_join") continue;
      const t = s.tasks.find(t => t.id === w.item.taskId);
      if (!t || t.status !== "open" || t.calls >= 3 ||
          !s.contacts.some(c => c.id === t.contactId && !c.doNotCall) ||
          s.tasks.some(o => o.contactId === t.contactId && o.lastCall === s.today)) return false;
      t.calls++;
      t.lastCall = s.today;
    }
    applyTo(s, changes);
    data().items.set(id, next);
    return true;
  },
  async items(id, kind, only = {}) {
    return structuredClone(itemsOf(id).filter((i) => i.kind === kind && (only.id === undefined || i.id === only.id) &&
      (only.key === undefined || i.key === only.key) && (only.taskId === undefined || i.taskId === only.taskId)));
  },
  async putFile(id, file) { must(id); data().files.set(id, [...(data().files.get(id) ?? []), file]); },
  async getFile(id, fileId) { return data().files.get(id)?.find((f) => f.id === fileId) ?? null; },
  async dropFile(id, fileId) { data().files.set(id, (data().files.get(id) ?? []).filter((f) => f.id !== fileId)); },
  async deleteSession(id) {
    for (const c of data().calls.values()) { // spent minutes stay counted, or starting again would give them back
      if (c.sessionId !== id || c.minutes === 0 || !(c.urlIssued || c.createdAt > canStillStart())) continue;
      data().usage.push({ id: c.id, sessionId: id, ipHash: c.ipHash ?? "", product: "voice", units: c.minutes, paise: 0,
        prices: "", state: "spent", createdAt: c.createdAt });
    }
    data().sessions.delete(id);
    sweep();
  },

  async reserve(row, caps, since) {
    const today = data().usage.filter((u) => u.createdAt >= since && u.state !== "released");
    const units = (match: (u: Used) => boolean) =>
      today.filter((u) => u.product === row.product && match(u)).reduce((n, u) => n + u.units, row.units);
    if (units((u) => u.sessionId === row.sessionId) > caps.session) return "session";
    if (units((u) => u.ipHash === row.ipHash) > caps.ip) return "ip";
    if (units(() => true) > caps.all) return "all";
    if (today.reduce((n, u) => n + u.paise, row.paise) > caps.paise) return "budget";
    data().usage.push({ ...row, state: "reserved", createdAt: new Date().toISOString() });
    return null;
  },
  async settle(id, state, used) {
    const row = data().usage.find((u) => u.id === id);
    if (row) Object.assign(row, { state, ...used });
  },
  async used(sessionId, since) {
    const sums: Record<string, number> = {};
    for (const u of data().usage) {
      if (u.sessionId === sessionId && u.createdAt >= since && u.state !== "released") sums[u.product] = (sums[u.product] ?? 0) + u.units;
    }
    return sums;
  },
  async usedByAll(since) {
    const units: Record<string, number> = {};
    let paise = 0;
    for (const u of data().usage) {
      if (u.createdAt < since || u.state === "released") continue;
      units[u.product] = (units[u.product] ?? 0) + u.units;
      paise += u.paise;
    }
    return { units, paise };
  },
};
