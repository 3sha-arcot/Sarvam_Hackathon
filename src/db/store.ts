import "server-only";
import type { CallResult, CallType, Outcome, Task, Turn } from "@/contracts/types";
import type { Change, Snapshot } from "@/core/changes";
import { UserError } from "./errors";
import { memoryStore } from "./memory";
import { supabaseStore } from "./supabase";

export interface NewCall {
  id: string;
  sessionId: string;
  taskId: string;
  mode: "voice" | "text";
  type: CallType;
  ipHash: string | null;
  minutes: number;
}

export interface SavedCall extends Omit<NewCall, "ipHash"> {
  urlIssued: boolean;
  turns: Turn[];
  interactionId: string | null;
  result: Omit<CallResult, "callId" | "state"> | null; // null until the call is finished
  createdAt: string;
  endedAt: string | null;
}
export type CallEdit = Partial<Omit<SavedCall, "id" | "sessionId" | "taskId" | "type" | "createdAt">>;
/** What must still be true for a change to a call to be saved. */
export interface CallCheck { ended?: boolean; urlIssued?: boolean; outcome?: Outcome }

export type ItemKind = "source" | "evidence" | "candidate" | "job" | "event" | "memory" | "proposal" | "artifact"
  | "translation" | "preference" | "feedback" | "reply" | "room" | "seat" | "room_join";

/** A small record that belongs to one board. `src/db/items.ts` gives each kind its own type. */
export interface Item<T = unknown> {
  id: string;
  kind: ItemKind;
  key: string | null; // the same key twice is the same thing twice
  taskId: string | null;
  state: string;
  version: number;
  data: T;
  createdAt: string;
}
export interface NewItem {
  id: string; kind: ItemKind; data: unknown; key?: string | null; taskId?: string | null; state?: string;
}
export type Write =
  /** `ifNew` skips it quietly when the key is taken. Otherwise a taken key stops everything. */
  | { do: "add"; item: NewItem; ifNew?: boolean }
  /** Only works on the version you read. */
  | { do: "set"; kind: ItemKind; id: string; version: number; state?: string; taskId?: string; data?: unknown }
  | { do: "drop"; kind: ItemKind; id: string };

export interface StoredFile { id: string; mime: string; bytes: Uint8Array<ArrayBuffer> }

export interface UsageRow {
  id: string; sessionId: string; ipHash: string; product: string; units: number; paise: number; prices: string;
}
export interface Caps { session: number; ip: number; all: number; paise: number }
export type FullCap = "session" | "ip" | "all" | "budget";

/** The few things the rest of the server needs from a database. */
export interface Store {
  createSession(id: string, kind: Snapshot["kind"], today: string): Promise<void>;
  deleteSessionsBefore(cutoff: string): Promise<void>;
  /** A kept board belongs to an account, so it isn't deleted with the old ones. */
  keepSession(sessionId: string): Promise<void>;
  setToday(sessionId: string, today: string): Promise<void>;
  /** Null when there is no such session. */
  load(sessionId: string): Promise<Snapshot | null>;
  /** Applied in order. */
  apply(sessionId: string, changes: Change[]): Promise<void>;
  /** Counts a call, but only if nobody else counted one since `calls` was read. */
  countCall(taskId: string, calls: number, today: string): Promise<boolean>;
  addCall(call: NewCall): Promise<void>;
  /** Null when this visitor has no such call. */
  loadCall(sessionId: string, callId: string): Promise<SavedCall | null>;
  /** Checks and saves in one step, so two requests at once can't both win. False if the check failed. */
  setCall(callId: string, edit: CallEdit, onlyIf?: CallCheck): Promise<boolean>;
  deleteCall(callId: string): Promise<void>;
  /** Voice minutes used by all visitors since a moment in real time, plus bookings that can still start. */
  minutesSince(isoTime: string, scope?: { sessionId: string } | { ipHash: string }): Promise<number>;

  // Everything below needs supabase/migrations/001_expansion.sql.
  /** All of it, or none of it. False when a task or a record isn't how you last saw it. */
  commit(sessionId: string, changes: Change[], writes: Write[], unchanged?: Task[]): Promise<boolean>;
  /** Oldest first. */
  items(sessionId: string, kind: ItemKind, only?: { id?: string; key?: string; taskId?: string }): Promise<Item[]>;
  putFile(sessionId: string, file: StoredFile): Promise<void>;
  getFile(sessionId: string, id: string): Promise<StoredFile | null>;
  dropFile(sessionId: string, id: string): Promise<void>;
  deleteSession(sessionId: string): Promise<void>;
  /** Sets money aside before a paid request. Null means go ahead. */
  reserve(row: UsageRow, caps: Caps, since: string): Promise<FullCap | null>;
  settle(id: string, state: "spent" | "unknown" | "released", used?: { units: number; paise: number }): Promise<void>;
  used(sessionId: string, since: string): Promise<Record<string, number>>;
  /** What all visitors together have used. Only for showing it: `reserve` is what decides. */
  usedByAll(since: string): Promise<{ units: Record<string, number>; paise: number }>;
}

/** False until the database has the new tables, so Phase 4 keeps working on an older one. */
export const hasExtras = () => store() === memoryStore || process.env.DB_EXTRAS === "1";

export function requireExtras(): void {
  if (!hasExtras()) throw new UserError(503, "This isn't set up here yet.");
}

let warned = false;

/** Supabase, or memory on a developer's computer when there are no Supabase settings. */
export function store(): Store {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) return supabaseStore;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Supabase settings are missing. See .env.example.");
  }
  if (!warned && process.env.NODE_ENV !== "test") {
    console.warn("No Supabase settings, so data is kept in memory and lost on restart.");
  }
  warned = true;
  return memoryStore;
}
