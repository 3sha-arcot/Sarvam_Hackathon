// What each reply, tap and answer changes. See docs/CONTRACTS.md, section 4.
// Nothing here reads a clock or a database: it takes a snapshot and returns a list of changes.
import type {
  Action, AppState, LinkProposal, Outcome, PromiseMade, Task, TaskDraft, Understanding,
} from "../contracts/types.ts";
import { resolveDate } from "./dates.ts";
import { handleReply, planToday, rootBlocker } from "./planner.ts";

export interface Contact { id: string; name: string; doNotCall: boolean }

/** Everything we know about one visitor. Tasks and promises are oldest first. */
export interface Snapshot {
  today: string;
  kind: AppState["kind"];
  contacts: Contact[];
  tasks: Task[];
  promises: PromiseMade[];
  createdAt?: string; // when the board was started, in real time
}

export type TaskEdit = Partial<Pick<Task, "status" | "due" | "nudgeOk" | "blockedBy" | "answer">>;

export type Change =
  | { do: "add_contact"; contact: Contact }
  | { do: "opt_out"; contactId: string }
  | { do: "add_task"; task: Task }
  | { do: "set_task"; id: string; set: TaskEdit }
  | { do: "add_promise"; promise: PromiseMade }
  | { do: "judge_promise"; id: string; kept: boolean };

type NewId = () => string;

const same = (a: string | null, b: string | null) =>
  a !== null && b !== null && a.trim().toLowerCase() === b.trim().toLowerCase();

const lastPromise = (s: Snapshot, taskId: string) => s.promises.findLast((p) => p.taskId === taskId);

/** The latest promise, unless it has already been judged. A broken promise stays broken. */
const livePromise = (s: Snapshot, taskId: string) => {
  const last = lastPromise(s, taskId);
  return last?.kept === null ? last : undefined;
};

const blankTask = (id: string, title: string): Task => ({
  id, title, owner: "contact", contactId: null, contactName: null, status: "open", due: null,
  calls: 0, lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null,
});

/** Works out the plan for every task. */
export function toAppState(s: Snapshot): AppState {
  const byId = new Map(s.tasks.map((t) => [t.id, t]));
  const plan: Record<string, Action> = {};
  const root: AppState["root"] = {};
  for (const t of s.tasks) {
    root[t.id] = rootBlocker(byId, t.id);
    plan[t.id] = planToday(byId, t.id, s.today);
    // The planner counts calls per task. A person with two tasks still gets one call a day.
    const calledToday = t.contactId !== null &&
      s.tasks.some((o) => o.contactId === t.contactId && o.lastCall === s.today);
    if (calledToday && (plan[t.id] === "call_them" || plan[t.id] === "remind_them")) plan[t.id] = "wait";
  }
  return { today: s.today, kind: s.kind, tasks: s.tasks, promises: s.promises, plan, root };
}

/** What a finished conversation changes. The words were said today. */
export function replyChanges(s: Snapshot, task: Task, u: Understanding, newId: NewId):
  { outcome: Outcome; proposal: LinkProposal | null; changes: Change[] } {
  const said = resolveDate(u.day, s.today);
  const date = said !== null && said >= s.today ? said : null; // a past day isn't a promise
  let outcome = handleReply(u.reply, u.p, date);
  if (outcome === "ask_who_is_blocking") {
    if (u.stuckP < 0.75) outcome = "check_with_you";
    else if (u.stuckWith === "contact" || u.stuckWith === "unclear") outcome = "try_again_later";
    else if (u.stuckWith === "supplier" && date === null) outcome = "try_again_later";
  }

  const set = (edit: TaskEdit): Change => ({
    do: "set_task", id: task.id, set: { ...edit, ...(u.nudgeOk !== null && { nudgeOk: u.nudgeOk }) },
  });
  const result = (changes: Change[], proposal: LinkProposal | null = null) => ({ outcome, proposal, changes });

  switch (outcome) {
    case "check_with_you":
    case "confirm_with_you":
      return result([]);
    case "save_new_date":
      return result([
        { do: "add_promise", promise: { id: newId(), taskId: task.id, words: u.quote, saidOn: s.today, due: date, kept: null } },
        set({ due: date }),
      ]);
    case "try_again_later":
      return result([set({ due: null })]);
    case "tell_you":
      return result([set({ status: "stopped" })]);
    case "never_call_again": {
      const theirs = s.tasks.filter((t) => t.status === "open" &&
        (t.id === task.id || (task.contactId !== null && t.contactId === task.contactId)));
      return result([
        ...(task.contactId ? [{ do: "opt_out", contactId: task.contactId } as const] : []),
        ...theirs.map((t): Change => ({ do: "set_task", id: t.id, set: { status: "stopped", nudgeOk: false } })),
      ]);
    }
    case "ask_who_is_blocking": {
      if (u.stuckWith === "supplier") return result([set({ due: date })]);
      const you = u.stuckWith === "customer";
      return result([set({ due: null })], {
        forTaskId: task.id,
        title: u.blockerTitle ?? (you ? "Your answer" : u.blockerContact ?? "Another worker's part"),
        owner: you ? "you" : "contact",
        contactName: you ? null : u.blockerContact,
        question: you ? u.question : null,
      });
    }
  }
}

/** What the agent tells someone at the start of their next call. It keeps what we already had to tell them. */
const news = (task: Task, text: string): TaskEdit => ({ answer: task.answer ? `${task.answer}. ${text}` : text });
const isDone = (task: Task) => `${task.title} ka kaam ho gaya hai`;

/** The user says whether the work got done. If it did, everyone who was waiting for it hears so. */
export function doneChanges(s: Snapshot, task: Task, done: boolean): Change[] {
  const promise = livePromise(s, task.id);
  const waiting = done ? s.tasks.filter((t) => t.blockedBy === task.id && t.status === "open") : [];
  return [
    ...(promise ? [{ do: "judge_promise", id: promise.id, kept: done } as const] : []),
    ...waiting.map((t): Change => ({ do: "set_task", id: t.id, set: news(t, isDone(task)) })),
    { do: "set_task", id: task.id, set: done ? { status: "done" } : { due: null } },
  ];
}

/** Your answer finishes a "you" task and goes to everyone who was waiting for it. */
export function answerChanges(s: Snapshot, task: Task, text: string): Change[] {
  return [
    ...s.tasks.filter((t) => t.blockedBy === task.id && t.status === "open")
      .map((t): Change => ({ do: "set_task", id: t.id, set: { answer: text } })),
    { do: "set_task", id: task.id, set: { answer: text, status: "done" } },
  ];
}

function findContact(s: Snapshot, name: string, newId: NewId): { contact: Contact; add: Change[] } {
  const known = s.contacts.find((c) => same(c.name, name));
  if (known) return { contact: known, add: [] };
  const contact: Contact = { id: newId(), name: name.trim(), doNotCall: false };
  return { contact, add: [{ do: "add_contact", contact }] };
}

/** Is `task` waiting, directly or not, for the task with this ID? */
function waitsFor(s: Snapshot, task: Task, id: string): boolean {
  const byId = new Map(s.tasks.map((t) => [t.id, t]));
  const seen = new Set<string>();
  for (let t: Task | undefined = task; t?.blockedBy && !seen.has(t.id); t = byId.get(t.blockedBy)) {
    if (t.blockedBy === id) return true;
    seen.add(t.id);
  }
  return false;
}

/** The user approved a link, so `task` now waits for someone else, or for you. */
export function linkChanges(s: Snapshot, task: Task, p: LinkProposal, newId: NewId): Change[] {
  const already = s.tasks.find((t) => t.id === task.blockedBy);
  if (already?.status === "open" && already.owner === p.owner && same(already.title, p.title)) return []; // tapped twice

  if (p.owner === "you") {
    const id = newId();
    return [
      { do: "add_task", task: { ...blankTask(id, p.title), owner: "you", question: p.question } },
      { do: "set_task", id: task.id, set: { blockedBy: id } },
    ];
  }

  const { contact, add } = findContact(s, p.contactName ?? p.title, newId);
  // Blaming someone we already asked must point at that same task. That's how a loop shows up.
  const theirs = s.tasks.filter((t) => t.contactId === contact.id && t.id !== task.id && t.status === "open");
  const existing = theirs.find((t) => same(t.title, p.title)) ?? theirs.find((t) => waitsFor(s, t, task.id));
  if (existing) return [{ do: "set_task", id: task.id, set: { blockedBy: existing.id } }];

  const id = newId();
  return [
    ...add,
    {
      do: "add_task",
      task: {
        ...blankTask(id, p.title), contactId: contact.id, contactName: contact.name,
        status: contact.doNotCall ? "stopped" : "open", // they opted out, so it's handed back to you
      },
    },
    { do: "set_task", id: task.id, set: { blockedBy: id } },
  ];
}

/**
 * Two dead ends only the user can open: people who wait for each other, and work we may not call about.
 * `task` goes ahead: it stops waiting, and hears why. Null when it isn't at a dead end.
 */
export function unblockChanges(s: Snapshot, task: Task): Change[] | null {
  const blocker = s.tasks.find((t) => t.id === task.blockedBy);
  if (task.status !== "open" || !blocker) return null;
  const why = blocker.status === "stopped" ? isDone(blocker)
    : waitsFor(s, task, task.id) ? "Pehle aap apna kaam kar dijiye" : null;
  return why === null ? null : [{ do: "set_task", id: task.id, set: { blockedBy: null, ...news(task, why) } }];
}

/** A promise the user added and checked on screen. `due` is what they agreed to. */
export function draftChanges(s: Snapshot, d: TaskDraft, newId: NewId): Change[] {
  const { contact, add } = d.contactName?.trim()
    ? findContact(s, d.contactName, newId) : { contact: null, add: [] };
  const id = newId();
  return [
    ...add,
    {
      do: "add_task",
      task: {
        ...blankTask(id, d.title), contactId: contact?.id ?? null, contactName: contact?.name ?? null, due: d.due,
      },
    },
    ...(d.words ? [{
      do: "add_promise",
      promise: { id: newId(), taskId: id, words: d.words, saidOn: d.saidOn, due: d.due, kept: null },
    } as const] : []),
  ];
}

/** The last thing they promised, in their own words. */
export const lastWords = (s: Snapshot, taskId: string) => lastPromise(s, taskId)?.words ?? "";
