import type { LocaleContext, LocalizedEvidence } from "./locales.ts";
// Shared types. Only lane A merges changes here. See docs/CONTRACTS.md.
// Dates are always YYYY-MM-DD strings in Indian time.
import type { Lang } from "./extras.ts";

export type Tense = "past" | "future" | "unclear";
export type Reply = "firm" | "vague" | "blocked" | "done" | "refused" | "opt_out";
export type StuckWith = "contact" | "another_worker" | "supplier" | "customer" | "unclear";
export type Role = "tailor" | "carpenter" | "ac_mechanic";
export type CallType = "first" | "reminder" | "follow_up";

export type Action =
  | "nothing" | "wait" | "wait_for_blocker" | "ask_you_for_input"
  | "ask_you_if_done" | "remind_them" | "call_them" | "hand_back";

export type Outcome =
  | "save_new_date" | "ask_who_is_blocking" | "confirm_with_you"
  | "tell_you" | "try_again_later" | "never_call_again" | "check_with_you";

export interface Task {
  id: string;
  title: string;
  owner: "contact" | "you";
  contactId: string | null;
  contactName: string | null;
  status: "open" | "done" | "stopped";
  due: string | null;        // null means there is no live promise
  calls: number;             // reminders count too
  lastCall: string | null;
  nudgeOk: boolean;          // they agreed to a reminder
  blockedBy: string | null;  // id of another task
  question: string | null;   // for "you" tasks: the one thing they need from you
  answer: string | null;     // what they hear at the start of the next call: what you said, or that they can start
}

export interface PromiseMade {
  id: string;
  taskId: string;
  words: string;
  saidOn: string;
  due: string | null;
  kept: boolean | null;
}

export interface Turn { who: "agent" | "contact"; text: string }

/** How a day was described. At most one of the first three is set. */
export interface DayMention {
  word: string | null;       // aaj, kal, parso, or a weekday from WEEKDAYS
  inDays: number | null;     // "do din mein" is 2
  dayOfMonth: number | null; // "28 tarikh" is 28
  tense: Tense;
}

/** What lane C returns after reading a conversation. It never contains a date. */
export interface Understanding {
  reply: Reply;
  p: number;                 // Prism's probability for `reply`
  stuckWith: StuckWith;
  stuckP: number;
  day: DayMention;
  reason: string | null;
  blockerTitle: string | null;   // "Wiring"
  blockerContact: string | null; // "Electrician"
  question: string | null;       // when stuck with the customer
  nudgeOk: boolean | null;       // null means it wasn't discussed
  quote: string;                 // their exact words
}

/** Shown to the user for "Is this right?" before anything is saved. */
export interface TaskDraft {
  localizedEvidence?: LocalizedEvidence;
  title: string;
  contactName: string | null;
  words: string;
  saidOn: string;
  day: DayMention;
  due: string | null;        // filled in by resolveDate, never by a model
}

export interface LinkProposal {
  forTaskId: string;
  title: string;
  owner: "contact" | "you";
  contactName: string | null;
  question: string | null;
}

export interface AppState {
  localeContext?: LocaleContext;
  today: string;
  kind: "story" | "game" | "own"; // "own" starts empty and follows the real date
  tasks: Task[];
  promises: PromiseMade[];
  plan: Record<string, Action>;      // by task id
  root: Record<string, { kind: "root" | "loop" | "stuck"; id: string }>;
}

export interface CallStart {
  recordingAvailable?: boolean;
  localeContext?: LocaleContext;
  callId: string;
  mode: "voice" | "text";            // "text" when the cap is reached
  type: CallType;
  variables: Record<string, string>; // agent_variables
  language?: Lang;                   // what the contact speaks. Missing means Hindi, as before
  greeting?: string;                 // the first line, when it isn't the Hindi one
  note?: string;                     // why this is a typed call, in a sentence to show: a limit that is used up, or a language our agent can't speak
}

export interface CallResult {
  callId: string;                    // the screen needs it for /confirm
  understanding: Understanding;
  outcome: Outcome;
  proposal: LinkProposal | null;     // needs the user's approval
  state: AppState;
}
