"use client";
import { useId, useRef, useState } from "react";
import { Icon } from "./icons";

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** A sound you can play, stop and move through. The line shows where the sound really is. */
export function Player({ src, label, autoPlay = false }: { src: string; label: string; autoPlay?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [now, setNow] = useState(0);
  const [length, setLength] = useState(0);
  const [broken, setBroken] = useState(false);
  const id = useId();
  const learn = () => { // a recording made in the browser has no length until it has been read to the end
    const d = audio.current?.duration ?? 0;
    if (Number.isFinite(d)) setLength(d);
  };
  if (broken) return <p role="alert" className="text-sm font-semibold">This sound can’t be played here.</p>;
  return (
    <div className="flex items-center gap-3 rounded-control border-[1.5px] border-line bg-paper py-1.5 ps-1.5 pe-4">
      <audio ref={audio} src={src} autoPlay={autoPlay} preload="metadata" aria-label={label} onError={() => setBroken(true)}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); learn(); }}
        onLoadedMetadata={learn} onDurationChange={learn} onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} />
      <button type="button" aria-label={`${playing ? "Pause" : "Play"}: ${label}`} onClick={() => { if (playing) audio.current?.pause(); else void audio.current?.play().catch(() => {}); }}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-foreground text-on-ink"><Icon name={playing ? "pause" : "play"} fill={playing ? "none" : "currentColor"} /></button>
      <label htmlFor={id} className="sr-only">Where it is in {label}</label>
      <input id={id} type="range" dir="ltr" min={0} max={length || 1} step={0.1} value={Math.min(now, length || 1)} disabled={!length}
        aria-valuetext={`${clock(now)} of ${clock(length)}`} style={{ "--at": `${length ? (now / length) * 100 : 0}%` } as React.CSSProperties}
        onChange={(e) => { const to = Number(e.target.value); setNow(to); if (audio.current) audio.current.currentTime = to; }} className="track min-w-0 flex-1" />
      <span aria-hidden className="shrink-0 pt-0.5 text-sm tabular-nums text-soft">{clock(now)}{length > 0 && ` / ${clock(length)}`}</span>
    </div>
  );
}
