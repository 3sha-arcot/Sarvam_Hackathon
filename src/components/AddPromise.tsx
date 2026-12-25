"use client";
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import type { TaskDraft } from "@/contracts/types";
import { toWav } from "./audio";
import { HoldToSpeak } from "./HoldToSpeak";
import { DateLeaf, Leaf } from "./Leaf";
import { longDate } from "./words";

const MAX_BYTES = 4_000_000;

interface Props {
  today: string;
  /** Reads words or sound. The form has `text` or `audio`, plus `saidOn`, as in /api/intake. */
  read: (form: FormData) => Promise<TaskDraft>;
  save: (draft: TaskDraft) => Promise<void>;
  onClose: () => void;
}

const message = (err: unknown) => (err instanceof Error && err.message) || "Something went wrong. Please try again.";

/** Speak, type or upload a promise, then check it. Nothing is saved until you say it's right. */
export function AddPromise({ today, read, save, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [text, setText] = useState("");
  const [saidOn, setSaidOn] = useState(today);
  const [draft, setDraft] = useState<TaskDraft | null>(null);
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");

  useEffect(() => { dialog.current?.showModal(); }, []);

  async function attempt(doing: string, work: () => Promise<void>) {
    setBusy(doing);
    setProblem("");
    try { await work(); } catch (err) { setProblem(message(err)); } finally { setBusy(""); }
  }

  const understand = (what: { text: string } | { audio: Blob; name: string }) => attempt("Reading it…", async () => {
    const form = new FormData();
    form.set("saidOn", saidOn);
    if ("text" in what) form.set("text", what.text);
    else form.set("audio", what.audio, what.name);
    setDraft(await read(form));
  });

  const upload = (file: File) => attempt("Opening it…", async () => {
    // Some browsers can't open WhatsApp's format. The server can, if the note is short.
    const wav = await toWav(file).catch((err) => { if (message(err).includes("too long")) throw err; return null; });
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
    <dialog ref={dialog} onClose={onClose} aria-labelledby={`${id}-title`}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-2xl bg-background p-5 text-foreground backdrop:bg-[rgb(8_18_24/0.6)]">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 id={`${id}-title`} className="headline text-3xl leading-none">{draft ? "Is this right?" : "Add a promise"}</h2>
        <button type="button" className="cursor-pointer text-soft underline underline-offset-4" onClick={() => dialog.current?.close()}>Close</button>
      </div>

      {!draft ? (
        <form key="say" onSubmit={submitWords} className="flex flex-col gap-4">
          <label className={label} htmlFor={`${id}-said`}>When did they say it?
            <input id={`${id}-said`} type="date" required max={today} value={saidOn}
              onChange={(e) => setSaidOn(e.target.value)} className="field mt-1 font-normal" />
          </label>
          <p className="-mt-3 text-sm text-soft">“Kal” counts from this day, so for an old voice note, pick the day it was sent.</p>
          <HoldToSpeak disabled={!!busy || !saidOn} onProblem={setProblem} onSound={(audio) => understand({ audio, name: "speech.wav" })} />
          <label className={`button-line has-focus-visible:outline-3 ${busy || !saidOn ? "pointer-events-none opacity-50" : ""}`}>Upload a voice note
            <input type="file" accept="audio/*,.opus,.ogg,.m4a" className="sr-only" disabled={!!busy || !saidOn}
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void upload(file); }} />
          </label>
          <label className={label} htmlFor={`${id}-text`}>Or type what they promised
            <textarea id={`${id}-text`} rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
              placeholder="Carpenter: cabinet budhvaar tak pakka" className="field mt-1 resize-none font-normal" />
          </label>
          <button className={text.trim() ? "button" : "button-line"} disabled={!!busy || !text.trim() || !saidOn}>Read it</button>
        </form>
      ) : (
        <form key="check" onSubmit={submitDraft} className="flex flex-col gap-4">
          <div className="flex gap-4">
            {draft.due ? <DateLeaf date={draft.due} /> : <Leaf look="none" top="kab?" middle="kal" />}
            <p className="pt-1">{draft.words && <>“{draft.words}”<br /></>}
              <span className="text-soft">Said on {longDate(draft.saidOn)}</span></p>
          </div>
          <label className={label} htmlFor={`${id}-work`}>The work
            <input id={`${id}-work`} required maxLength={80} value={draft.title} onChange={(e) => edit({ title: e.target.value })} className="field mt-1 font-normal" />
          </label>
          <label className={label} htmlFor={`${id}-who`}>Who promised it
            <input id={`${id}-who`} required maxLength={60} value={draft.contactName ?? ""} placeholder="Carpenter"
              onChange={(e) => edit({ contactName: e.target.value || null })} className="field mt-1 font-normal" />
          </label>
          <label className={label} htmlFor={`${id}-due`}>Promised for
            <input id={`${id}-due`} type="date" min={draft.saidOn} value={draft.due ?? ""}
              onChange={(e) => edit({ due: e.target.value || null })} className="field mt-1 font-normal" />
          </label>
          {!draft.due && <p className="-mt-3 text-sm text-soft">They didn&rsquo;t give a clear day. Leave it empty and we&rsquo;ll ask them.</p>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="button-line" disabled={!!busy} onClick={() => setDraft(null)}>Go back</button>
            <button className="button" disabled={!!busy}>Yes, save it</button>
          </div>
        </form>
      )}
      <p role="status" className="mt-3 text-sm empty:hidden">{busy}</p>
      <p role="alert" className="mt-3 text-sm font-semibold empty:hidden">{problem}</p>
    </dialog>
  );
}
