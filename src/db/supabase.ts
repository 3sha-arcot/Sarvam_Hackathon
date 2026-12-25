import "server-only";
import type { PromiseMade, Task } from "@/contracts/types";
import type { Change, TaskEdit } from "@/core/changes";
import { db } from "./client";
import { canStillStart } from "./clock";
import type { CallEdit, SavedCall, Store } from "./store";

/** Supabase returns errors instead of throwing them, which makes them easy to miss. */
async function run<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(`Database: ${error.message}`);
  return data;
}

const COLUMN: Record<keyof TaskEdit, string> = {
  status: "status", due: "due", nudgeOk: "nudge_ok", blockedBy: "blocked_by", answer: "answer",
};
const CALL_COLUMN: Record<keyof CallEdit, string> = {
  mode: "mode", minutes: "minutes", urlIssued: "url_issued", turns: "turns",
  interactionId: "interaction_id", result: "understanding", endedAt: "ended_at",
};

const change = (sessionId: string, c: Change): PromiseLike<unknown> => {
  switch (c.do) {
    case "add_contact":
      return run(db().from("contacts").insert({
        id: c.contact.id, session_id: sessionId, name: c.contact.name, do_not_call: c.contact.doNotCall,
      }));
    case "opt_out":
      return run(db().from("contacts").update({ do_not_call: true })
        .eq("id", c.contactId).eq("session_id", sessionId));
    case "add_task":
      return run(db().from("tasks").insert({
        id: c.task.id, session_id: sessionId, title: c.task.title, owner: c.task.owner,
        contact_id: c.task.contactId, status: c.task.status, due: c.task.due, calls: c.task.calls,
        last_call: c.task.lastCall, nudge_ok: c.task.nudgeOk, blocked_by: c.task.blockedBy,
        question: c.task.question, answer: c.task.answer,
      }));
    case "set_task": {
      const row = Object.fromEntries(Object.entries(c.set).map(([k, v]) => [COLUMN[k as keyof TaskEdit], v]));
      return run(db().from("tasks").update(row).eq("id", c.id).eq("session_id", sessionId));
    }
    case "add_promise":
      return run(db().from("promises").insert({
        id: c.promise.id, task_id: c.promise.taskId, words: c.promise.words,
        said_on: c.promise.saidOn, due: c.promise.due, kept: c.promise.kept,
      }));
    case "judge_promise":
      return run(db().from("promises").update({ kept: c.kept }).eq("id", c.id));
  }
};

interface ContactRow { id: string; name: string; do_not_call: boolean }
interface TaskRow {
  id: string; title: string; owner: Task["owner"]; contact_id: string | null; status: Task["status"];
  due: string | null; calls: number; last_call: string | null; nudge_ok: boolean;
  blocked_by: string | null; question: string | null; answer: string | null; promises: PromiseRow[];
}
interface PromiseRow {
  id: string; task_id: string; words: string; said_on: string; due: string | null;
  kept: boolean | null; created_at: string;
}
interface CallRow {
  id: string; session_id: string; task_id: string; mode: SavedCall["mode"]; type: SavedCall["type"];
  minutes: number; url_issued: boolean; turns: SavedCall["turns"]; interaction_id: string | null;
  understanding: SavedCall["result"]; created_at: string; ended_at: string | null;
}

export const supabaseStore: Store = {
  async createSession(id, kind, today) { await run(db().from("sessions").insert({ id, kind, today })); },
  async deleteSessionsBefore(cutoff) {
    // Contacts, tasks, promises and calls cascade from sessions.
    await run(db().from("sessions").delete().lt("created_at", cutoff));
  },
  async setToday(id, today) { await run(db().from("sessions").update({ today }).eq("id", id)); },

  async load(id) {
    const [session, contacts, tasks] = await Promise.all([
      run(db().from("sessions").select("kind, today").eq("id", id).maybeSingle()),
      run(db().from("contacts").select("id, name, do_not_call").eq("session_id", id).returns<ContactRow[]>()),
      run(db().from("tasks").select("*, promises(*)").eq("session_id", id).order("created_at")
        .returns<TaskRow[]>()),
    ]);
    if (!session) return null;
    const names = new Map((contacts ?? []).map((c) => [c.id, c.name]));
    const rows = tasks ?? [];
    return {
      today: session.today, kind: session.kind,
      contacts: (contacts ?? []).map((c) => ({ id: c.id, name: c.name, doNotCall: c.do_not_call })),
      tasks: rows.map((t): Task => ({
        id: t.id, title: t.title, owner: t.owner, contactId: t.contact_id,
        contactName: t.contact_id ? names.get(t.contact_id) ?? null : null,
        status: t.status, due: t.due, calls: t.calls, lastCall: t.last_call, nudgeOk: t.nudge_ok,
        blockedBy: t.blocked_by, question: t.question, answer: t.answer,
      })),
      promises: rows.flatMap((t) => t.promises)
        .sort((a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0))
        .map((p): PromiseMade => ({
          id: p.id, taskId: p.task_id, words: p.words, saidOn: p.said_on, due: p.due, kept: p.kept,
        })),
    };
  },

  async apply(sessionId, changes) { for (const c of changes) await change(sessionId, c); },

  async countCall(taskId, calls, today) {
    // One statement, so two taps at the same moment can't both win.
    const rows = await run(db().from("tasks").update({ calls: calls + 1, last_call: today })
      .eq("id", taskId).eq("calls", calls).or(`last_call.is.null,last_call.neq.${today}`).select("id"));
    return (rows ?? []).length === 1;
  },

  async addCall(c) {
    await run(db().from("calls").insert({
      id: c.id, session_id: c.sessionId, task_id: c.taskId, mode: c.mode, type: c.type,
      ip_hash: c.ipHash, minutes: c.minutes,
    }));
  },
  async loadCall(sessionId, id) {
    const c = await run(db().from("calls").select("*").eq("id", id).eq("session_id", sessionId)
      .maybeSingle<CallRow>());
    return c && {
      id: c.id, sessionId: c.session_id, taskId: c.task_id, mode: c.mode, type: c.type, minutes: c.minutes,
      urlIssued: c.url_issued, turns: c.turns, interactionId: c.interaction_id, result: c.understanding,
      createdAt: c.created_at, endedAt: c.ended_at,
    };
  },
  async setCall(id, edit, { ended, urlIssued, outcome } = {}) {
    const row = Object.fromEntries(Object.entries(edit).map(([k, v]) => [CALL_COLUMN[k as keyof CallEdit], v]));
    let query = db().from("calls").update(row).eq("id", id);
    if (ended !== undefined) query = ended ? query.not("ended_at", "is", null) : query.is("ended_at", null);
    if (urlIssued !== undefined) query = query.eq("url_issued", urlIssued);
    if (outcome !== undefined) query = query.eq("understanding->>outcome", outcome);
    return ((await run(query.select("id"))) ?? []).length === 1;
  },
  async deleteCall(id) { await run(db().from("calls").delete().eq("id", id)); },
  async minutesSince(isoTime, scope) {
    let query = db().from("calls").select("minutes").gte("created_at", isoTime)
      .gt("minutes", 0).or(`url_issued.eq.true,created_at.gt.${canStillStart()}`);
    if (scope) query = "sessionId" in scope
      ? query.eq("session_id", scope.sessionId) : query.eq("ip_hash", scope.ipHash);
    const rows = await run(query.returns<{ minutes: number }[]>());
    return (rows ?? []).reduce((sum, r) => sum + r.minutes, 0);
  },
};
