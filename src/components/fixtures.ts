// Fixed sample data for /screens and the tests. The real board uses /api/state.
import type { Action, AppState, CallResult, LinkProposal, Outcome, Task, Understanding } from "@/contracts/types";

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
  outside: state(WEDNESDAY, [task("tiles", "Tiles", "Mason", { ...called, blockedBy: "cabinets" }), cabinets(waiting),
    wiring({ ...called, blockedBy: "cabinets" })], ["hand_back", "hand_back", "hand_back"]),
  stuck: state(WEDNESDAY, [cabinets(waiting), wiring({ status: "stopped" })], ["hand_back", "nothing"]),
  outOfCalls: state("2027-01-02", [cabinets({ calls: 3, lastCall: "2027-01-01" })], ["hand_back"]),
  done: state(WEDNESDAY, [cabinets({ status: "done", due: WEDNESDAY })], ["nothing"]),
};

const NO_DAY = { word: null, inDays: null, dayOfMonth: null, tense: "unclear" } as const;
/** A finished call about the kitchen cabinets, on Wednesday. */
function result(quote: string, outcome: Outcome, edit: Partial<Understanding> = {}, proposal: LinkProposal | null = null, after: Partial<Task> = {}): CallResult {
  return {
    callId: "sample", outcome, proposal, state: state(WEDNESDAY, [cabinets({ ...called, ...after })], ["wait"]),
    understanding: { reply: "vague", p: 0.95, stuckWith: "contact", stuckP: 0.9, day: NO_DAY, reason: null,
      blockerTitle: null, blockerContact: null, question: null, nudgeOk: null, quote, ...edit },
  };
}
const link = (edit: Partial<LinkProposal>): LinkProposal =>
  ({ forTaskId: "cabinets", title: "Wiring", owner: "contact", contactName: "Electrician", question: null, ...edit });

/** The same call, when the electrician is on the board too. */
const withWiring = (r: CallResult, edit: Partial<Task> = {}): CallResult =>
  ({ ...r, state: state(WEDNESDAY, [cabinets(called), wiring({ ...called, ...edit })], ["wait", "wait"]) });

/** Every way a call can end. Lane B and lane A make the real ones. */
export const RESULTS: Record<string, CallResult> = {
  "A new date": result("Shukravaar tak pakka", "save_new_date", { reply: "firm" }, null, { due: "2027-01-01" }),
  "Blames another worker": result("Bhaiya, wiring hi nahi hui", "ask_who_is_blocking", { reply: "blocked", stuckWith: "another_worker" }, link({})),
  "Blames someone who waits for them": withWiring(result("Bhaiya, wiring hi nahi hui", "ask_who_is_blocking",
    { reply: "blocked", stuckWith: "another_worker" }, link({ title: "Bijli ka kaam" })), { blockedBy: "cabinets" }),
  "Maybe someone you know": withWiring(result("Bijli wale ne line nahi daali", "ask_who_is_blocking",
    { reply: "blocked", stuckWith: "another_worker" }, link({ title: "Bijli ka kaam", contactName: "Bijli wala" }))),
  "Another worker, not named": result("Pehle doosra kaam khatam ho", "ask_who_is_blocking", { reply: "blocked", stuckWith: "another_worker" }, link({ title: "Another worker's part", contactName: null })),
  "Blames you": result("Switch kahan lagane hain, kisi ne bataya hi nahi", "ask_who_is_blocking", { reply: "blocked", stuckWith: "customer" },
    link({ title: "Switch positions", owner: "you", contactName: null, question: "Switch kahan lagane hain?" })),
  "A delivery with a day": result("Laminate shukravaar ko aayega", "ask_who_is_blocking", { reply: "blocked", stuckWith: "supplier" }, null, { due: "2027-01-01" }),
  "A delivery with no day": result("Laminate aaya hi nahi", "try_again_later", { reply: "blocked", stuckWith: "supplier" }),
  "No clear day": result("Haan haan, ho jayega", "try_again_later"),
  "Says it’s done": result("Woh toh ho gaya", "confirm_with_you", { reply: "done" }),
  "Refuses": result("Yeh mujhse nahi hoga", "tell_you", { reply: "refused" }, null, { status: "stopped" }),
  "Opts out": result("Mujhe phone mat karna", "never_call_again", { reply: "opt_out" }, null, { status: "stopped" }),
  "Not sure what they meant": result("Dekhte hain, budh ya guru", "check_with_you", { reply: "firm", p: 0.6, day: { ...NO_DAY, inDays: 1, tense: "future" } }),
  "Said nothing": result("", "try_again_later"),
};
/** The task those calls were about. */
export const CALLED_TASK = cabinets();
