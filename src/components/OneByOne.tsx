"use client";
import { useId, useState } from "react";
import { joinAnswers, looksMany, roomFor } from "@/core/question-parts";
import { api } from "./api";
import { T, useWords } from "./Locale";

/** A long question, one small piece at a time. Your answers land in the box as one text, and you send it yourself. */
export function OneByOne({ taskId, question, onDone }: { taskId: string; question: string; onDone: (text: string) => void }) {
  const id = useId();
  const { t } = useWords();
  const [parts, setParts] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [none, setNone] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  if (!looksMany(question) || none) return none ? <p role="status" className="text-sm text-soft"><T k="oneWhole" /></p> : null;
  async function start() {
    setBusy(true);
    try {
      const got = await api<{ parts: string[] }>("/api/intake/parts", { taskId });
      if (got.parts.length && roomFor(got.parts)) { setParts(got.parts); setAnswers(got.parts.map(() => "")); setAt(0); } else setNone(true);
    } catch { setNone(true); } finally { setBusy(false); }
  }
  if (!parts) return <button type="button" lang="hi-Latn" disabled={busy} className="button-line self-start" onClick={() => void start()}>Ek ek karke jawab do</button>;
  const last = at === parts.length - 1;
  const go = () => {
    if (!last) return setAt(at + 1);
    const text = joinAnswers(parts, answers);
    setParts(null);
    if (text) onDone(text);
  };
  return (
    <div role="group" aria-label={t("oneTitle")} className="flex flex-col gap-2.5 rounded-control border border-line p-3">
      <p className="text-sm text-soft tabular-nums">{at + 1} / {parts.length}</p>
      <label htmlFor={id} dir="auto" className="text-lg leading-snug font-bold">{parts[at]}?</label>
      <input key={at} id={id} dir="auto" autoFocus autoComplete="off" className="field" maxLength={roomFor(parts)} value={answers[at]}
        onChange={(e) => setAnswers(answers.map((a, i) => (i === at ? e.target.value : a)))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); go(); } }} />
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="button-line" onClick={go}><T k={last ? "oneFinish" : answers[at].trim() ? "oneNext" : "oneSkip"} /></button>
        {at > 0 && <button type="button" className="button-quiet" onClick={() => setAt(at - 1)}><T k="oneBack" /></button>}
        <button type="button" lang="hi-Latn" className="button-quiet" onClick={() => setParts(null)}>Rehne do</button>
      </div>
    </div>
  );
}
