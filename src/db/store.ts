import "server-only";
import type { CallType } from "@/contracts/types";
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

/** The few things the rest of the server needs from a database. */
export interface Store {
  createSession(id: string, kind: Snapshot["kind"], today: string): Promise<void>;
  setToday(sessionId: string, today: string): Promise<void>;
  /** Null when there is no such session. */
  load(sessionId: string): Promise<Snapshot | null>;
  /** Applied in order. */
  apply(sessionId: string, changes: Change[]): Promise<void>;
  /** Counts a call, but only if nobody else counted one since `calls` was read. */
  countCall(taskId: string, calls: number, today: string): Promise<boolean>;
  addCall(call: NewCall): Promise<void>;
  setCall(callId: string, edit: Pick<NewCall, "mode" | "minutes">): Promise<void>;
  deleteCall(callId: string): Promise<void>;
  /** Voice minutes used or reserved by all visitors since a moment in real time. */
  minutesSince(isoTime: string): Promise<number>;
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
