"use client";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/contracts/extras";
import { LANGS, LANGUAGES } from "@/core/languages";
import { api } from "./api";
import { useAttempt } from "./hooks";

type Fields = { name: string; title: string; due: string | null };
const voices = LANGS.filter(l => LANGUAGES[l].voice);

export function SpokenReview({ preferred, name, title, due }: Fields & { preferred: Lang }) {
  const [choice, choose] = useState<Lang | null>(null);
  const lang = choice ?? (LANGUAGES[preferred].voice ? preferred : "en-IN");
  if (!name.trim() || !title.trim()) return null;
  return <details className="rounded-control border border-line px-3" onToggle={e => {
    if (!e.currentTarget.open) e.currentTarget.querySelector("audio")?.pause();
  }}>
    <summary className="cursor-pointer py-3 text-sm font-semibold">Listen before saving · {LANGUAGES[lang].own}</summary>
    <div className="grid gap-2 pb-3">
      <label className="text-sm">Read aloud in
        <select className="field mt-1" value={lang} onChange={e => choose(e.target.value as Lang)}>
          {voices.map(l => <option value={l} key={l}>{LANGUAGES[l].own} · {LANGUAGES[l].name}</option>)}
        </select>
      </label>
      <p className="text-xs text-soft">In live mode Sarvam reads the name, work and date. The clip isn’t saved to your board.</p>
      <Preview key={JSON.stringify([lang, name, title, due])} lang={lang} name={name} title={title} due={due} />
    </div>
  </details>;
}

function Preview(fields: Fields & { lang: Lang }) {
  const [clip, setClip] = useState<{ text: string; url: string; sample: boolean } | null>(null);
  const { busy, problem, attempt } = useAttempt();
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = player.current;
    if (!audio?.closest("details")?.open) return;
    // Mobile browsers can require another tap. Leave native playback controls available.
    void audio.play().catch(() => {});
    return () => audio.pause();
  }, [clip]);
  return clip ? <>
    <p dir="auto" lang={fields.lang}>{clip.text}</p>
    {clip.sample && <p className="text-sm">Sample audio · a beep only</p>}
    <audio ref={player} className="w-full min-w-0" controls src={clip.url} aria-label="Promise preview" />
  </> : <>
    <button type="button" className="button-line" disabled={!!busy}
      onClick={() => void attempt("Preparing audio…", async () => setClip(await api("/api/media/review", fields)))}>
      {busy || "Read this promise"}
    </button>
    {problem && <p role="alert">{problem}</p>}
  </>;
}
