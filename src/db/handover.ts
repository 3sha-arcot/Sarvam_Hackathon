// What you can pass on once an answer is approved: text, a document, sound. It's always made from the approved words.
import "server-only";
import type { Artifact, Lang } from "@/contracts/extras";
import type { Task } from "@/contracts/types";
import type { Snapshot } from "@/core/changes";
import { inOwnLetters, translate, translateExactly } from "@/understand/translate";
import { isLive } from "@/voice/sarvam";
import { speak, VOICE_MODEL } from "@/voice/tts";
import { UserError } from "./errors";
import { add, byKey, commit, hash, newId } from "./items";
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

const LABELS = {
  en: { question: "The question", answer: "The answer", end: (day: string) => `Approved by the customer. As of ${day}. Made with Kal Pakka.` },
  // Sarvam translates only what is in the page's own language, so a Hindi page needs Hindi headings.
  hi: { question: "सवाल", answer: "जवाब", end: (day: string) => `ग्राहक ने यह जवाब मंज़ूर किया है। तारीख ${day}। Kal Pakka से बना।` },
};
/** Only this task and its approved words. Nothing about anyone else. */
export function handoverHtml(s: Snapshot, task: Pick<Task, "title" | "question" | "answer">, say = LABELS.en): string {
  const question = task.question ? `<h2>${say.question}</h2><p>${safeHtml(task.question)}</p>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><title>${safeHtml(task.title)}</title></head><body>
<h1>${safeHtml(task.title)}</h1>${question}
<h2>${say.answer}</h2><p>${safeHtml(task.answer ?? "")}</p>
<hr><p>${say.end(s.today)}</p></body></html>`;
}

export async function handoverFile(sessionId: string, taskId: string, from: Lang): Promise<StoredFile & { name: string }> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  approvedText(task);
  const [title, question, answer] = await Promise.all([task.title, task.question ?? "", task.answer!].map((t) => (t ? inOwnLetters(t, from) : t)));
  const html = handoverHtml(s, { title, question, answer }, from === "hi-IN" ? LABELS.hi : LABELS.en);
  return { id: task.id, name: "handover.html", mime: "text/html", bytes: new TextEncoder().encode(html) as Uint8Array<ArrayBuffer> };
}

const pending = new Map<string, ReturnType<typeof translate>>();
function once(key: string, run: () => ReturnType<typeof translate>) {
  const existing = pending.get(key);
  if (existing) return existing;
  const work = run().finally(() => pending.delete(key));
  pending.set(key, work);
  return work;
}

/** A translation, kept so the same words are paid for once. It belongs to this board and goes with it. */
export async function translated(who: Visitor, text: string, from: Lang | null, to: Lang) {
  const input = text.trim();
  if (!input || from === to) return { text: input, warnings: [], sample: false };
  const key = await hash("translate/2", isLive() ? "live" : "sample", from ?? "auto", to, input);
  const kept = await byKey(who.sessionId, "translation", key);
  if (kept) return { ...kept.data, sample: kept.state === "sample" };
  const legs = from === "en-IN" || to === "en-IN" ? 1 : 2;
  const { sample, ...made } = await once(who.sessionId + key, () =>
    paid(who, "translate", legs * Math.max(0.1, input.length / 1000), () => translate(input, from, to)));
  await commit(who.sessionId, [], [add("translation", made, { key, state: sample ? "sample" : "ready" }, true)]);
  return { ...made, sample };
}

/** Your approved answer in their language, and turned back into yours so you can check it. The name of the work stays as it is. */
export async function passedOn(who: Visitor, task: Task, to: Lang) {
  approvedText(task);
  const input = task.answer!;
  const show = (t: { text: string; warnings: string[]; back?: string }, sample: boolean) =>
    ({ text: task.owner === "you" ? `${task.title}: ${t.text}` : t.text, back: t.back ?? "", warnings: t.warnings, sample });
  const key = await hash("exact/2", isLive() ? "live" : "sample", to, input);
  const kept = await byKey(who.sessionId, "translation", key);
  if (kept) return show(kept.data, kept.state === "sample");
  const { sample, ...made } = await paid(who, "translate", Math.max(0.1, input.length / 250), () => translateExactly(input, to));
  await commit(who.sessionId, [], [add("translation", made, { key, state: sample ? "sample" : "ready" }, true)]);
  return show(made, sample);
}

/** Reads some text aloud. The same words in the same voice are made once, and only when you ask. */
export async function spoken(who: Visitor, text: string, lang: Lang, task?: { s: Snapshot; id: string }): Promise<Artifact> {
  const key = await hash(VOICE_MODEL, isLive() ? "live" : "sample", lang, text);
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
