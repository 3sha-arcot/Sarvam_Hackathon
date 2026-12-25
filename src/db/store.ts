import "server-only";
import type { CallResult, CallType, Outcome, Turn } from "@/contracts/types";
import type { Change, Snapshot } from "@/core/changes";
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

/** The few things the rest of the server needs from a database. */
export interface Store {
  createSession(id: string, kind: Snapshot["kind"], today: string): Promise<void>;
  deleteSessionsBefore(cutoff: string): Promise<void>;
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
