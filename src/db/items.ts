import "server-only";
import type {
  Candidate, EvidenceRef, JobKind, Lang, Proposal, Source, TaskEvent,
} from "@/contracts/extras";
import type { Task } from "@/contracts/types";
import type { Change } from "@/core/changes";
import { UserError } from "./errors";
import { hasExtras, store, type Item, type ItemKind, type NewItem, type Write } from "./store";

/** What each kind of record holds. The rest (ID, state, task) is on the record itself. */
export interface Data {
  room: import("../core/room").RoomData;
  seat: { room: string; index: number; browser?: string };
  room_join: { day: string };
  source: Pick<Source, "kind" | "name" | "mime" | "hasFile"> & { hash: string; saidOn: string | null; consent: true };
  evidence: Omit<EvidenceRef, "id">;
  candidate: Omit<Candidate, "id" | "state" | "version" | "taskId">;
  job: JobData;
  event: Omit<TaskEvent, "id" | "taskId" | "at">;
  memory: { vector: number[]; model: string };
  proposal: Pick<Proposal, "kind" | "text" | "why" | "evidence" | "warnings" | "sample"> & { taskIs: string };
  artifact: { kind: "audio"; language: Lang; text: string; sample: boolean };
  translation: { text: string; warnings: string[]; back?: string };
  preference: { scenarios?: import("../core/progress.ts").SavedPlan[]; lang?: Lang; uiLang?: Lang; audioLang?: Lang };
  feedback: { about: string; words: string };
  /** A link the contact can answer on. The record's ID is the call's ID. */
  reply: { proposed?: string; language?: Lang; expires: string; repliedOn: string | null;
    /** What they still need, and whether you've dealt with it. */
    need?: import("../core/reply-types.ts").Need; settled?: true };
}

export interface JobData {
  kind: JobKind;
  sourceId: string | null;
  language: Lang | null;
  sample: boolean;
  remote: Record<string, string>; // Sarvam's IDs. Never sent to the browser
  step: string | null;
  problem: string | null;
  tries: number;
  nextAt: string;  // don't ask Sarvam before this
  deadline: string;
  saidOn: string | null;
  usage: { units: number; unit: string } | null;
}

export type Of<K extends keyof Data> = Item<Data[K]> & { kind: K };
export const newId = () => crypto.randomUUID();

export const all = async <K extends keyof Data>(sessionId: string, kind: K, only?: { taskId?: string; key?: string }) =>
  (await store().items(sessionId, kind, only)) as Of<K>[];

/** One record from this visitor's own board. */
export async function one<K extends keyof Data>(sessionId: string, kind: K, id: string): Promise<Of<K>> {
  const [found] = await store().items(sessionId, kind, { id });
  if (!found) throw new UserError(404, "We couldn't find that. It may have been removed.");
  return found as Of<K>;
}
export const byKey = async <K extends keyof Data>(sessionId: string, kind: K, key: string) =>
  ((await store().items(sessionId, kind, { key }))[0] ?? null) as Of<K> | null;

export const add = <K extends keyof Data>(kind: K, data: Data[K], rest: Partial<Omit<NewItem, "kind" | "data">> = {}, ifNew = false):
  Write & { do: "add" } => ({ do: "add", item: { id: newId(), kind, data, ...rest }, ...(ifNew && { ifNew }) });
export const edit = <K extends keyof Data>(item: Of<K>, change: { state?: string; taskId?: string; data?: Data[K] }): Write =>
  ({ do: "set", kind: item.kind as ItemKind, id: item.id, version: item.version, ...change });

/** The parts of a task that a decision was based on. If they differ later, the decision is out of date. */
export const taskIs = (t: Task) => [t.status, t.due, t.blockedBy, t.answer].join("|");

export const stale = () => new UserError(409, "This changed while you were looking at it. Reload and check again.");

/** Saves everything together, or tells the user it's out of date. */
export async function commit(sessionId: string, changes: Change[], writes: Write[], unchanged: Task[] = []): Promise<void> {
  if (!hasExtras()) { // an older database: tasks still work, and only their history is missing
    if (writes.some((w) => w.do !== "add" || w.item.kind !== "event")) throw new UserError(503, "This isn't set up here yet.");
    if (changes.length) await store().apply(sessionId, changes);
    return;
  }
  if (changes.length + writes.length === 0) return;
  if (!(await store().commit(sessionId, changes, writes, unchanged))) throw stale();
}

/** A short, stable name for some content, so the same thing isn't paid for twice. */
export async function hash(...parts: (string | Uint8Array<ArrayBuffer>)[]): Promise<string> {
  const pieces = parts.map((p) => (typeof p === "string" ? new TextEncoder().encode(`${p.length}:${p}`) : p));
  const digest = await crypto.subtle.digest("SHA-256", await new Blob(pieces).arrayBuffer());
  return Buffer.from(digest).toString("base64url");
}
