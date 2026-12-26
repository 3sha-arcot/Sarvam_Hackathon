// The inbox: files and text come in, candidates come out, and only you can turn one into a task.
import "server-only";
import type { Candidate, Source } from "@/contracts/extras";
import type { AppState, Task } from "@/contracts/types";
import type { Snapshot } from "@/core/changes";
import type { Found } from "@/understand/multi-draft";
import { fileType, isLocked, pdfPages, withoutHidden } from "@/understand/upload";
import { addTask } from "./apply";
import { UserError } from "./errors";
import { add, all, byKey, commit, edit, hash, newId, one, stale, type Of } from "./items";
import { likeness } from "./memory-search";
import { store, type Write } from "./store";
import type { Visitor } from "./usage";

export const MAX_BYTES = 4_000_000; // Vercel stops requests at 4.5 MB
const MAX_FILES = 12;
const KINDS: Record<string, Source["kind"]> = { "application/pdf": "document", "image/png": "image", "image/jpeg": "image" };

/** Checks a file by its contents, then keeps it privately on this board. The same file twice is kept once. */
export async function addFile(sessionId: string, file: Blob, allowed: RegExp, saidOn: string | null): Promise<Of<"source">> {
  if (file.size === 0) throw new UserError(400, "That file is empty.");
  if (file.size > MAX_BYTES) throw new UserError(413, "That file is too big. Please keep it under 4 MB.");
  const sent = new Uint8Array(await file.arrayBuffer());
  const mime = fileType(sent);
  if (!mime || !allowed.test(mime)) throw new UserError(415, "We can't open that kind of file.");
  const bytes = withoutHidden(sent, mime); // a photo can say where you live
  if (!bytes) throw new UserError(422, "That picture is damaged. Please try another copy, or a screenshot of it.");
  if (mime === "application/pdf") {
    if (isLocked(bytes)) throw new UserError(422, "That PDF has a password. Please save a copy without one.");
    if ((pdfPages(bytes) ?? 1) > 10) throw new UserError(413, "That PDF is too long. Please keep it to 10 pages.");
  }
  const key = await hash(bytes);
  const known = await byKey(sessionId, "source", key);
  if (known) return known;
  const mine = await all(sessionId, "source");
  if (mine.filter((s) => s.data.hasFile).length >= MAX_FILES) {
    throw new UserError(409, `This board can hold ${MAX_FILES} files. Remove one first.`);
  }
  const id = newId();
  const name = (file instanceof File ? file.name : "file").replace(/[^\p{L}\p{N}. _-]/gu, "").slice(-80) || "file";
  await store().putFile(sessionId, { id, mime, bytes });
  await commit(sessionId, [], [add("source",
    { kind: KINDS[mime] ?? "audio", name, mime, hasFile: true, hash: key, saidOn, consent: true }, { id, key })]).catch(async (err) => {
    await store().dropFile(sessionId, id); // the same file arrived twice at once
    if (!(err instanceof UserError && err.status === 409)) throw err;
  });
  return (await byKey(sessionId, "source", key))!;
}

export async function addText(sessionId: string, text: string, saidOn: string | null): Promise<Of<"source">> {
  const key = await hash(text, saidOn ?? "");
  await commit(sessionId, [], [add("source",
    { kind: "text", name: "Pasted text", mime: "text/plain", hasFile: false, hash: key, saidOn, consent: true }, { key }, true)]);
  return (await byKey(sessionId, "source", key))!;
}

/** Saves what was found, with a note next to anything that looks like a task you already have. */
export async function candidateWrites(who: Visitor, s: Snapshot, sourceId: string, list: Found[]): Promise<Write[]> {
  const similar = await likeness(who, s, list.map((f) => f.draft));
  // One page for each line, even if the same file is read twice, as a page and then as a quotation.
  const keys = await Promise.all(list.map((f) => hash(sourceId, f.draft.words)));
  return list.flatMap((f, i) => (keys.indexOf(keys[i]) < i ? [] : [add("candidate", {
    ...f, sourceId, similar: similar[i], evidence: f.evidence.map((e) => ({ ...e, id: newId(), sourceId })),
  }, { key: keys[i], state: "pending" }, true)]));
}

export const showCandidate = (c: Of<"candidate">): Candidate =>
  ({ ...c.data, id: c.id, state: c.state as Candidate["state"], version: c.version, taskId: c.taskId });

export interface Inbox { sources: Source[]; candidates: Candidate[] }
export async function readInbox(sessionId: string): Promise<Inbox> {
  const [sources, candidates] = await Promise.all([all(sessionId, "source"), all(sessionId, "candidate")]);
  return {
    sources: sources.map((s) => ({
      id: s.id, kind: s.data.kind, name: s.data.name, mime: s.data.mime, hasFile: s.data.hasFile, createdAt: s.createdAt,
    })),
    candidates: candidates.map(showCandidate),
  };
}

export interface Checked { version: number; title: string; contactName: string; saidOn: string; due: string | null }

/** You checked it, so it becomes a task, once. The page it came from goes into the task's history. */
export async function accept(sessionId: string, id: string, checked: Checked): Promise<AppState> {
  const c = await one(sessionId, "candidate", id);
  if (c.state !== "pending" || c.version !== checked.version) throw stale();
  return addTask(sessionId, {
    title: checked.title, contactName: checked.contactName, words: c.data.draft.words, saidOn: checked.saidOn,
    day: c.data.draft.day, due: checked.due,
  }, (taskId) => ({
    from: { evidence: c.data.evidence, language: c.data.evidence[0]?.language ?? null },
    writes: [edit(c, { state: "accepted", taskId }), ...c.data.evidence.map(({ id: evidenceId, ...e }) =>
      add("evidence", e, { id: evidenceId, taskId }))],
  }));
}

/** It's a no, so its words go too. Only the fact that you said no is left, or the same file would ask again. */
export async function reject(sessionId: string, id: string, version: number): Promise<void> {
  const c = await one(sessionId, "candidate", id);
  if (c.state === "rejected") return;
  if (c.state !== "pending" || c.version !== version) throw stale();
  await commit(sessionId, [], [edit(c, { state: "rejected", data: {
    ...c.data, draft: { ...c.data.draft, words: "", title: "", contactName: null }, evidence: [], similar: [], warnings: [],
  } })]);
}

/** Removes a file and everything read from it that you didn't accept. Quotes you accepted stay in the task's history. */
export async function removeSource(sessionId: string, id: string): Promise<void> {
  const source = await one(sessionId, "source", id);
  const candidates = (await all(sessionId, "candidate")).filter((c) => c.data.sourceId === id && c.state !== "accepted");
  const jobs = (await all(sessionId, "job")).filter((j) => j.data.sourceId === id);
  await store().dropFile(sessionId, source.id);
  await commit(sessionId, [], [
    { do: "drop", kind: "source", id: source.id },
    ...candidates.map((c): Write => ({ do: "drop", kind: "candidate", id: c.id })),
    ...jobs.map((j): Write => ({ do: "drop", kind: "job", id: j.id })),
  ]);
}

export const openTask = (s: Snapshot, id: string): Task => {
  const task = s.tasks.find((t) => t.id === id);
  if (!task) throw new UserError(404, "We couldn't find that task.");
  return task;
};
