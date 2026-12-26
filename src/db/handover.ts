// What you can pass on once an answer is approved: text, a document, sound. It's always made from the approved words.
import "server-only";
import type { Artifact, Lang } from "@/contracts/extras";
import type { Task } from "@/contracts/types";
import type { Snapshot } from "@/core/changes";
import { translate } from "@/understand/translate";
import { speak, VOICE_MODEL } from "@/voice/tts";
import { UserError } from "./errors";
import { add, byKey, commit, edit, hash, newId, one } from "./items";
import { findTask, getSnapshot } from "./state";
import { store, type StoredFile } from "./store";
import { note } from "./timeline";
import { paid, type Visitor } from "./usage";

/** The approved answer for a task. `task` is the one you answered, or one that was waiting for it. */
export function approvedText(task: Task): string {
  if (!task.answer) throw new UserError(409, "Approve an answer first. Then you can share it.");
  return task.owner === "you" ? `${task.title}: ${task.answer}` : task.answer;
}

export const safeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Only this task and its approved words. Nothing about anyone else. */
export function handoverHtml(s: Snapshot, task: Task): string {
  const question = task.question ? `<h2>The question</h2><p>${safeHtml(task.question)}</p>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${safeHtml(task.title)}</title></head><body>
<h1>${safeHtml(task.title)}</h1>${question}
<h2>The answer</h2><p>${safeHtml(task.answer ?? "")}</p>
<hr><p>Approved by the customer. As of ${s.today}. Made with Kal Pakka.</p></body></html>`;
}

export async function handoverFile(sessionId: string, taskId: string): Promise<StoredFile & { name: string }> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  approvedText(task);
  return { id: task.id, name: "handover.html", mime: "text/html", bytes: new TextEncoder().encode(handoverHtml(s, task)) as Uint8Array<ArrayBuffer> };
}

/** A translation, kept so the same words are paid for once. It belongs to this board and goes with it. */
export async function translated(who: Visitor, text: string, from: Lang | null, to: Lang) {
  const input = text.trim();
  if (!input || from === to) return { text: input, warnings: [], sample: false };
  const key = await hash("translate/1", from ?? "auto", to, input);
  const kept = await byKey(who.sessionId, "translation", key);
  if (kept) return { ...kept.data, sample: kept.state === "sample" };
  const { sample, ...made } = await paid(who, "translate", Math.max(0.1, input.length / 1000), () => translate(input, from, to));
  await commit(who.sessionId, [], [add("translation", made, { key, state: sample ? "sample" : "ready" }, true)]);
  return { ...made, sample };
}

/** Reads some text aloud. The same words in the same voice are made once, and only when you ask. */
export async function spoken(who: Visitor, text: string, lang: Lang, task?: { s: Snapshot; id: string }): Promise<Artifact> {
  const key = await hash(VOICE_MODEL, lang, text);
  const kept = await byKey(who.sessionId, "artifact", key);
  if (kept) return show(kept.id, kept.data);
  const sound = await paid(who, "tts", Math.max(0.2, text.length / 1500), () => speak(text, lang));
  const id = newId();
  const data = { kind: "audio" as const, language: lang, text, sample: sound.sample };
  await store().putFile(who.sessionId, { id, mime: sound.mime, bytes: sound.bytes });
  await commit(who.sessionId, [], [
    add("artifact", data, { id, key, taskId: task?.id ?? null }),
    ...(task ? [note(task.s, task.id, { type: "file_made", actor: "app", language: lang, detail: "Made a spoken version of your approved answer." })] : []),
  ]);
  return show(id, data);
}
const show = (id: string, data: Omit<Artifact, "id" | "url">): Artifact => ({ ...data, id, url: `/api/media/audio/${id}` });

/** Marks a draft as not wanted. */
export async function dismiss(sessionId: string, id: string): Promise<void> {
  const draft = await one(sessionId, "proposal", id);
  if (draft.state === "pending") await commit(sessionId, [], [edit(draft, { state: "rejected" })]);
}
