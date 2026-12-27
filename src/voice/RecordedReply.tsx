"use client";
import { useEffect, useRef, useState } from "react";
import { record, toWav } from "@/components/audio";
import { Icon } from "@/components/icons";
import { Level, useLevel } from "@/components/Level";
import type { Lang } from "@/contracts/extras";
import { LANGUAGES, toLang } from "@/core/languages";
import { recordProblem, type labels } from "./labels";

type Stage = "idle" | "permission" | "recording" | "encoding" | "review" | "sending";
type Props = { language: Lang; words: (typeof labels)[Lang]; disabled: boolean; onBusy: (value: boolean) => void;
  onDraft: (text: string, note: string) => void } & ({ callId: string; to?: undefined } | { to: string; callId?: undefined });

/** Nothing leaves the browser until the user explicitly approves transcription. */
export function RecordedReply({ callId, to = `/api/calls/${callId}/listen`, language, words: l, disabled, onBusy, onDraft }: Props) {
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState("");
  const { heard, push, clear } = useLevel();
  const current = useRef<{ stop?: () => Promise<Blob>; timer?: number; wav?: Blob; request?: AbortController }>({});
  useEffect(() => () => {
    const pending = current.current;
    current.current = {};
    pending.request?.abort();
    clearTimeout(pending.timer);
    void pending.stop?.().catch(() => {});
  }, []);

  function reset(message = "") {
    const pending = current.current;
    current.current = {};
    pending.request?.abort();
    clearTimeout(pending.timer);
    void pending.stop?.().catch(() => {});
    onBusy(false);
    setStage("idle");
    setError(message);
  }

  async function stop() {
    const pending = current.current;
    const finish = pending.stop;
    if (!finish) return;
    pending.stop = undefined;
    clearTimeout(pending.timer);
    setStage("encoding");
    try {
      pending.wav = await toWav(await finish());
      if (pending === current.current) setStage("review");
    } catch { if (pending === current.current) reset(l.error); }
  }

  async function start() {
    const pending = current.current;
    setError("");
    onBusy(true);
    setStage("permission");
    try {
      clear();
      const finish = await record(push);
      if (pending !== current.current) { await finish(); return; }
      pending.stop = finish;
      pending.timer = window.setTimeout(stop, 27000);
      setStage("recording");
    } catch (err) { if (pending === current.current) reset(recordProblem(err, l)); }
  }

  async function listen() {
    const pending = current.current;
    if (!pending.wav || pending.request) return;
    setStage("sending");
    const form = new FormData();
    form.set("audio", pending.wav, "reply.wav");
    form.set("consent", "yes");
    pending.request = new AbortController();
    pending.timer = window.setTimeout(() => pending.request?.abort(), 35000);
    try {
      const res = await fetch(to, { method: "POST", body: form, signal: pending.request.signal });
      if (!res.ok) throw new Error();
      const result = await res.json();
      if (pending !== current.current) return;
      const heard = toLang(result.detectedLanguage);
      const mismatch = heard && heard !== language;
      reset();
      onDraft(result.text, [result.sample && l.sample, mismatch && `${LANGUAGES[heard].name} ≠ ${LANGUAGES[language].name}`, l.review].filter(Boolean).join(" · "));
    } catch { if (pending === current.current) reset(l.error); }
  }

  return <div className="flex flex-wrap items-center gap-2">
    {stage === "idle" && <button className="button-line" disabled={disabled} onClick={start}><Icon name="mic" /><span>{l.record} (27s)</span></button>}
    {stage === "recording" && <button className="button" onClick={stop}>{l.stop}</button>}
    {stage === "review" && <button className="button" onClick={listen}>{l.consent}</button>}
    {stage !== "idle" && <button className="button-line" onClick={() => reset()}>{l.cancel}</button>}
    <span role="status">{stage === "permission" ? l.record + "…" : stage === "encoding" || stage === "sending" ? "…" : error}</span>
    {stage === "recording" && <div className="w-full"><Level heard={heard} max={27} /></div>}
  </div>;
}
