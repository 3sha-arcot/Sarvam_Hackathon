// Fixed sample data for building screens. Card D2 replaces it with /api/state.
import type { Action, AppState, Task, TaskDraft } from "@/contracts/types";

const task = (id: string, title: string, contactName: string | null, edit: Partial<Task> = {}): Task => ({
  id, title, owner: contactName ? "contact" : "you", contactId: contactName && `contact-${contactName}`, contactName,
  status: "open", due: null, calls: 0, lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null, ...edit,
});

/** Works out who is at the end of each chain, so a fixture can't disagree with itself. */
function state(today: string, tasks: Task[], plan: Action[]): AppState {
  const root: AppState["root"] = {};
  for (const start of tasks) {
    const seen = new Set<string>();
    let t = start;
    for (;;) {
      if (seen.has(t.id)) { root[start.id] = { kind: "loop", id: t.id }; break; }
      seen.add(t.id);
      const next = tasks.find((x) => x.id === t.blockedBy);
      if (t.status === "stopped") { root[start.id] = { kind: "stuck", id: t.id }; break; }
      if (!next || next.status === "done") { root[start.id] = { kind: "root", id: t.id }; break; }
      t = next;
    }
  }
  return {
    today, kind: "story", tasks, root,
    plan: Object.fromEntries(tasks.map((t, i) => [t.id, plan[i]])),
    promises: [{
      id: "p1", taskId: "cabinets", words: "Cabinet budhvaar tak pakka", saidOn: "2026-12-28", due: "2026-12-30",
      kept: today > "2026-12-28" && !tasks[0].due ? false : null,
    }],
  };
}

const MONDAY = "2026-12-28", TUESDAY = "2026-12-29", WEDNESDAY = "2026-12-30", THURSDAY = "2026-12-31";
const cabinets = (edit: Partial<Task> = {}) => task("cabinets", "Kitchen cabinets", "Carpenter", edit);
const wiring = (edit: Partial<Task> = {}) => task("wiring", "Wiring", "Electrician", edit);
const switches = (edit: Partial<Task> = {}) =>
  task("switches", "Switch positions", null, { question: "Switch kahan lagane hain?", ...edit });
const called = { calls: 1, lastCall: WEDNESDAY };
const waiting = { ...called, blockedBy: "wiring" };

/** "Kitchen kab banega?" from PLAN.md, one picture for each step. */
export const KITCHEN = {
  promised: state(MONDAY, [cabinets({ due: WEDNESDAY })], ["wait"]),
  due: state(WEDNESDAY, [cabinets({ due: WEDNESDAY })], ["ask_you_if_done"]),
  broken: state(WEDNESDAY, [cabinets()], ["call_them"]),
  electrician: state(WEDNESDAY, [cabinets(waiting), wiring()], ["wait_for_blocker", "call_them"]),
  you: state(WEDNESDAY, [cabinets(waiting), wiring({ ...called, blockedBy: "switches" }), switches()],
    ["wait_for_blocker", "wait_for_blocker", "ask_you_for_input"]),
  answered: state(WEDNESDAY, [cabinets(waiting), wiring({ ...called, blockedBy: "switches", answer: "Fridge ke paas, do switch" }),
    switches({ status: "done", answer: "Fridge ke paas, do switch" })], ["wait_for_blocker", "wait", "nothing"]),
  thursday: state(THURSDAY, [cabinets(waiting), wiring({ ...called, blockedBy: "switches", answer: "Fridge ke paas, do switch" }),
    switches({ status: "done", answer: "Fridge ke paas, do switch" })], ["wait_for_blocker", "call_them", "nothing"]),
};

/** The endings the kitchen story doesn't reach. */
export const OTHERS = {
  reminder: state(TUESDAY, [cabinets({ due: WEDNESDAY, nudgeOk: true })], ["remind_them"]),
  loop: state(WEDNESDAY, [cabinets(waiting), wiring({ ...called, blockedBy: "cabinets" })], ["hand_back", "hand_back"]),
  stuck: state(WEDNESDAY, [cabinets(waiting), wiring({ status: "stopped" })], ["hand_back", "nothing"]),
  outOfCalls: state("2027-01-02", [cabinets({ calls: 3, lastCall: "2027-01-01" })], ["hand_back"]),
  done: state(WEDNESDAY, [cabinets({ status: "done", due: WEDNESDAY })], ["nothing"]),
};

/** What reading a promise returns, until card C1 is connected. */
export const SAMPLE_DRAFT: TaskDraft = {
  title: "Blouse stitching", contactName: "Tailor", words: "Parso tak pakka de dunga", saidOn: WEDNESDAY,
  day: { word: "parso", inDays: null, dayOfMonth: null, tense: "future" }, due: "2027-01-01",
};
