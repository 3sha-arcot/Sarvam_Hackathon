// Shared types for the inbox, memory, handover and teammate. Only lane A merges changes here.
// See docs/CONTRACTS.md, section 7. None of these can change a task by themselves.
import type { TaskDraft } from "./types.ts";

/** Our own language codes. Adapters translate them, because Sarvam's APIs don't agree on Odia. */
export type Lang =
  | "hi-IN" | "kn-IN" | "ta-IN" | "te-IN" | "mr-IN" | "pa-IN" | "bn-IN" | "gu-IN" | "ml-IN" | "od-IN" | "en-IN"
  | "as-IN" | "ur-IN" | "ne-IN" | "kok-IN" | "ks-IN" | "sd-IN" | "sa-IN" | "sat-IN" | "mni-IN" | "brx-IN" | "mai-IN" | "doi-IN";

/** What was said about the work. Only "firm" can carry a date without you setting it. */
export type CandidateKind = "firm" | "estimate" | "request" | "completed" | "unclear";

/** Where some words came from. `quote` is always copied from the source, never written by a model. */
export interface EvidenceRef {
  id: string;
  sourceId: string;
  quote: string;
  language: Lang | null;
  page: number | null;
  box: [number, number, number, number] | null; // left, top, right, bottom, from 0 to 1
  startMs: number | null;
  endMs: number | null;
  speaker: string | null; // a label such as "Speaker 1", never a guess at who it is
  exact: boolean;         // false when we couldn't match it to the text, so you should compare it yourself
}

export interface Source {
  id: string;
  kind: "document" | "image" | "text" | "audio";
  name: string;
  mime: string;
  hasFile: boolean;
  createdAt: string;
}

export interface Candidate {
  id: string;
  sourceId: string;
  state: "pending" | "accepted" | "rejected";
  version: number;
  taskId: string | null;
  draft: TaskDraft;
  kind: CandidateKind;
  saidOnKnown: boolean; // false means "kal" can't be worked out until you say when it was written
  evidence: EvidenceRef[];
  warnings: string[];
  similar: { taskId: string; why: string }[];
}

export type JobKind = "document" | "quotation" | "meeting" | "translate_document" | "dub" | "teammate";
export type JobState =
  | "queued" | "submitted" | "processing" | "partial" | "completed" | "failed" | "canceled" | "expired";

export interface JobView {
  id: string;
  kind: JobKind;
  state: JobState;
  taskId: string | null;
  sourceId: string | null;
  language: Lang | null;
  step: string | null;    // what Sarvam says it is doing. Never a made-up percentage.
  problem: string | null; // a sentence for the user
  waitMs: number;         // ask again after this long. 0 means it's over.
  files: { type: "video" | "audio" | "subtitles" | "document"; url: string }[];
  sample: boolean;        // true when SARVAM_FAKE made it up
  createdAt: string;
}

export type EventType =
  | "task_added" | "promise_made" | "promise_kept" | "promise_broken" | "call_finished" | "check_needed"
  | "corrected" | "blocker_linked" | "unblocked" | "answer_approved" | "opted_out" | "stopped" | "done_confirmed"
  | "file_made" | "photo_added";

/** One line in a task's history. Nothing edits or removes them while the board exists. */
export interface TaskEvent {
  localizedEvidence?: import("./locales.ts").LocalizedEvidence;
  id: string;
  taskId: string;
  type: EventType;
  actor: "you" | "them" | "app";
  storyDay: string;      // the board's day
  at: string;            // the real time
  quote: string | null;  // their words, or yours
  language: Lang | null;
  detail: string | null; // what changed, in our words
  evidence: EvidenceRef[];
  callId: string | null; // set when there is a recording to check
}

export interface MemoryHit {
  id: string;
  taskId: string | null;
  title: string;
  contactName: string | null;
  quote: string;
  saidOn: string | null;
  by: "meaning" | "words"; // how we found it
}
export interface MemoryResult {
  hits: MemoryHit[];
  answer: { text: string; from: string[] } | null; // `from` holds hit IDs. Null when nothing backs an answer.
  mode: "meaning" | "words"; // "words" when embeddings are off or down
}

export interface RiskReason { code: RiskCode; line: string }
export type RiskCode =
  | "past_due" | "due_soon_blocked" | "due_soon" | "blocked" | "loop" | "no_date" | "date_moved" | "missed_before"
  | "out_of_calls" | "needs_you";
export interface Risk { level: "overdue" | "high" | "attention" | "none"; reasons: RiskReason[] }

/** One thing that is holding up others. */
export interface Impact {
  rootId: string;
  kind: "root" | "loop" | "stuck";
  direct: string[];     // tasks waiting for exactly this
  downstream: string[]; // everything that waits for it, directly or not
  overdue: number;
  yours: boolean;
  why: string[];
}

export interface Artifact { id: string; kind: "audio"; language: Lang; url: string; text: string; sample: boolean }

export interface Proposal {
  id: string;
  taskId: string;
  kind: "answer" | "handover" | "follow_up";
  text: string;
  why: string | null;
  evidence: string[]; // event IDs
  state: "pending" | "approved" | "rejected";
  warnings: string[];
  sample: boolean;
}

/** What the hosted teammate suggested, after our code checked every line against the real board. */
export interface TeammatePlan {
  asOf: string;
  actions: { taskId: string; action: string; why: string; evidence: string[] }[];
  drafts: Proposal[];
  questions: string[];
  dropped: number; // suggestions we threw away because they broke a rule or pointed at nothing
}

export type Feature =
  | "document" | "translate" | "memory" | "dictate" | "speech" | "dub" | "translate_document" | "meeting"
  | "teammate" | "voice" | "clip";
export interface Capability {
  state: "live" | "sample" | "off";
  why: string | null;      // when it's off
  instead: string;         // what you can do without it
  left: number | null;     // uses left today on this board
}

export interface Workspace {
  uiLang: Lang;
  audioLang: Lang;
  contacts: { id: string; name: string; lang: Lang; doNotCall: boolean }[];
  features: Record<Feature, Capability>;
  expiresAt: string;
}
