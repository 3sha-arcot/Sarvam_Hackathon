"use client";
import { useId, useState, type SubmitEvent } from "react";
import type { TaskDraft } from "@/contracts/types";
import { SpokenReview } from "./SpokenReview";
import { toLang } from "@/core/languages";
import { problemIn } from "./api";
import { toWav } from "./audio";
import { Dialog } from "./Dialog";
import { HoldToSpeak } from "./HoldToSpeak";
import { Icon } from "./icons";
import { DateLeaf, Leaf } from "./Leaf";
import { useWords } from "./Locale";
import { calendarDate, htmlLanguage } from "./messages";
import { LangPicker } from "./LangPicker";
import type { Lang } from "@/contracts/extras";

const MAX_BYTES = 4_000_000;

interface Props {
  localized?: boolean;
  listening?: Lang;
  today: string;
  /** Reads words or sound. The form has `text` or `audio`, plus `saidOn`, as in /api/intake. */
  read: (form: FormData) => Promise<TaskDraft>;
  save: (draft: TaskDraft) => Promise<void>;
  onClose: () => void;
}

/** Speak, type or upload a promise, then check it. Nothing is saved until you say it's right. */
export function AddPromise({ localized = false, listening, today, read, save, onClose }: Props) {
  const id = useId();
  const { lang, msg, words, review } = useWords();
  const [language, setLanguage] = useState<Lang>("hi-IN");
  const [automatic, setAutomatic] = useState(false);
  const [text, setText] = useState("");
  const [saidOn, setSaidOn] = useState(today);
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  async function attempt(doing: string, work: () => Promise<void>) {
    setBusy(doing);
    setProblem("");
    try { await work(); } catch (err) { setProblem(problemIn(err)); } finally { setBusy(""); }
  }

  const understand = (what: { text: string } | { audio: Blob; name: string }) => attempt("Reading it…", async () => {
    const form = new FormData();
    form.set("saidOn", saidOn);
    if (localized) form.set("language", automatic ? "auto" : language);
    if ("text" in what) form.set("text", what.text);
    else form.set("audio", what.audio, what.name);
    setDraft(await read(form));
  });

  const upload = (file: File) => attempt("Opening it…", async () => {
    // Some browsers can't open WhatsApp's format. The server can, if the note is short.
    const wav = await toWav(file).catch((err) => { if (problemIn(err).includes("too long")) throw err; return null; });
    if (!wav && file.size > MAX_BYTES) throw new Error("That recording is too long. Please keep it under 2 minutes.");
    await understand({ audio: wav ?? file, name: wav ? "note.wav" : file.name });
  });

  function submitWords(e: SubmitEvent) {
    e.preventDefault();
    if (text.trim()) void understand({ text: text.trim() });
  }
  function submitDraft(e: SubmitEvent) {
    e.preventDefault();
    if (draft) void attempt("Saving…", async () => { await save(draft); onClose(); });
  }
  const edit = (change: Partial<TaskDraft>) => setDraft((d) => d && { ...d, ...change });

  const label = "text-sm font-semibold";
  return (
    <Dialog title={draft ? msg.review : words.add} onClose={onClose}>
      {!draft ? (
        <form key="say" onSubmit={submitWords} className="flex flex-col gap-5">
          <HoldToSpeak disabled={!!busy || !saidOn} onProblem={setProblem} onSound={(audio) => understand({ audio, name: "speech.wav" })} />
          <div className="flex flex-col gap-2.5">
            <label className={label} htmlFor={`${id}-text`}>{msg.type}
              <textarea dir="auto" lang={automatic ? undefined : htmlLanguage(language)} id={`${id}-text`} rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
                placeholder="Carpenter: cabinet budhvaar tak pakka" className="field mt-1 resize-none font-normal" />
            </label>
            <div className="flex flex-wrap gap-2.5">
              <button className={`${text.trim() ? "button" : "button-line"} flex-1`} disabled={!!busy || !text.trim() || !saidOn}>{msg.read}</button>
              <label className={`button-line flex-1 has-focus-visible:outline-3 ${busy || !saidOn ? "is-off pointer-events-none" : ""}`}><Icon name="wave" />{msg.upload}
                <input type="file" accept="audio/*,.opus,.ogg,.m4a" className="sr-only" disabled={!!busy || !saidOn}
                  onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
              </label>
            </div>
          </div>
          <div className="grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
            <label className={label} htmlFor={`${id}-said`}>{msg.said}
              <input dir="auto" id={`${id}-said`} type="date" required max={today} value={saidOn}
                onChange={(e) => setSaidOn(e.target.value)} className="field mt-1 font-normal" />
            </label>
            {localized && <LangPicker value={language} label={msg.input} onPick={setLanguage} disabled={automatic || !!busy} />}
            <p className="text-sm text-soft">“Kal” counts from this day, so for an old voice note, pick the day it was sent.</p>
            {localized && <label className="flex items-start gap-3"><input type="checkbox" className="check" disabled={!!busy} checked={automatic}
              onChange={(e) => setAutomatic(e.target.checked)} /> <span className="text-sm leading-6">{review.auto}</span></label>}
          </div>
        </form>
      ) : (
        <form key="check" onSubmit={submitDraft} className="flex flex-col gap-4">
          <div className="flex gap-4">
            {draft.due ? <DateLeaf date={draft.due} /> : <Leaf look="none" top="kab?" middle="kal" />}
            <p className="pt-1">{draft.words && <><bdi>“{draft.words}”</bdi><br /></>}
              <span className="text-soft">{msg.said} <bdi>{calendarDate(draft.saidOn, lang)}</bdi></span></p>
          </div>
          {draft.localizedEvidence && (
            <div className="sheet px-4 pt-4 pb-3">
              <strong>{msg.original}</strong>
              <p className="whitespace-pre-wrap" dir="auto" lang={draft.localizedEvidence.originalLocale ?? undefined}>{draft.localizedEvidence.originalText}</p>
              {draft.localizedEvidence.canonicalText && <details><summary>{msg.translation} · English</summary>
                <p dir="ltr" lang="en">{draft.localizedEvidence.canonicalText}</p></details>}
              {["failed","needs_review"].includes(draft.localizedEvidence.translationState) && <p role="alert">{msg.review}</p>}
            </div>
          )}
          <label className={label} htmlFor={`${id}-work`}>{msg.work}
            <input dir="auto" id={`${id}-work`} required maxLength={80} value={draft.title} placeholder="Kitchen cabinets" onChange={(e) => edit({ title: e.target.value })} className="field mt-1 font-normal" />
          </label>
          <label className={label} htmlFor={`${id}-who`}>{msg.who}
            <input dir="auto" id={`${id}-who`} required maxLength={60} value={draft.contactName ?? ""} placeholder="Carpenter"
              onChange={(e) => edit({ contactName: e.target.value || null })} className="field mt-1 font-normal" />
          </label>
          <label className={label} htmlFor={`${id}-due`}>{msg.due}
            <input dir="auto" id={`${id}-due`} type="date" min={draft.saidOn} value={draft.due ?? ""}
              onChange={(e) => edit({ due: e.target.value || null })} className="field mt-1 font-normal" />
          </label>
          {localized && <SpokenReview preferred={toLang(draft.localizedEvidence?.originalLocale ?? draft.localizedEvidence?.detectedLocale) ?? (automatic ? listening ?? lang : language)}
            name={draft.contactName ?? ""} title={draft.title} due={draft.due} />}
          {!draft.due && <p className="-mt-3 text-sm text-soft">{lang === "en-IN" ? "They didn’t give a clear day. Leave it empty and we’ll ask them." : msg.noDate}</p>}
          <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
            <button type="button" className="button-line" disabled={!!busy} onClick={() => setDraft(null)}>{msg.back}</button>
            <button className="button" disabled={!!busy}>{msg.save}</button>
          </div>
        </form>
      )}
      <p role="status" className="mt-3 text-sm empty:hidden">{busy}</p>
      <p role="alert" className="mt-3 text-sm font-semibold empty:hidden">{problem}</p>
    </Dialog>
  );
}
