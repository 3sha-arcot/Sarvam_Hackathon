"use client";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { MAX_SECONDS, record, toWav } from "./audio";
import { Icon } from "./icons";
import { Level, useLevel } from "./Level";

type Stage = "idle" | "asking" | "holding" | "tapped" | "saving";
const LABEL: Record<Stage, string> = {
  idle: "Hold to speak", asking: "Allow the microphone…", holding: "Listening. Let go when you're done",
  tapped: "Listening. Tap when you're done", saving: "One moment…",
};

interface Props {
  disabled: boolean;
  idleLabel?: string;
  /** Stops by itself a little before this. */
  maxSeconds?: number;
  onSound: (wav: Blob) => void; onProblem: (sentence: string) => void;
}

/** Hold it like a walkie-talkie. A quick tap also works: it listens until the next tap. */
export function HoldToSpeak({ disabled, idleLabel, maxSeconds = MAX_SECONDS, onSound, onProblem }: Props) {
  const [stage, setStage] = useState<Stage>("idle");
  const { heard, push, clear } = useLevel();
  const now = useRef({ held: false, pressedAt: 0, stop: null as null | (() => Promise<Blob>), limit: 0, gone: false });

  useEffect(() => {
    const ref = now.current;
    ref.gone = false;
    return () => { ref.gone = true; clearTimeout(ref.limit); void ref.stop?.(); };
  }, []);

  async function finish() {
    const { stop, limit } = now.current;
    if (!stop) return;
    now.current.stop = null;
    clearTimeout(limit);
    setStage("saving");
    try {
      const wav = await toWav(await stop());
      if (!now.current.gone) onSound(wav);
    } catch {
      onProblem("We couldn't hear that. Please try again, or type it.");
    } finally {
      setStage("idle");
    }
  }

  async function press() {
    if (stage === "tapped") return finish();
    if (stage !== "idle") return;
    Object.assign(now.current, { held: true, pressedAt: performance.now() });
    setStage("asking");
    try {
      clear();
      const stop = await record(push);
      if (now.current.gone) return void stop();
      now.current.stop = stop;
      now.current.limit = window.setTimeout(finish, (maxSeconds - (maxSeconds > 60 ? 5 : 2)) * 1000);
      setStage(now.current.held ? "holding" : "tapped"); // they may have let go to allow the microphone
    } catch (err) {
      setStage("idle");
      const name = err instanceof Error ? err.name : "";
      onProblem(name === "NotAllowedError" ? "The microphone is blocked. You can type it instead."
        : "We couldn't find a microphone. You can type it instead.");
    }
  }

  function letGo() {
    now.current.held = false;
    if (stage !== "holding") return;
    if (performance.now() - now.current.pressedAt < 400) setStage("tapped");
    else void finish();
  }

  const isKey = (e: KeyboardEvent) => e.key === " " || e.key === "Enter";
  const on = stage === "holding" || stage === "tapped";
  return (
    <div className="flex flex-col gap-2">
      <button type="button" disabled={disabled || stage === "saving"} className={`button min-h-16 w-full touch-none text-lg ${on ? "bg-thread! text-[#14273d]!" : ""}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); void press(); }}
        onPointerUp={letGo} onPointerCancel={letGo} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) void press(); } }}
        onKeyUp={(e) => { if (isKey(e)) { e.preventDefault(); letGo(); } }}>
        <Icon name="mic" size={24} />
        <span aria-live="polite">{stage === "idle" && idleLabel ? idleLabel : LABEL[stage]}</span>
      </button>
      {on && <Level heard={heard} max={maxSeconds} />}
    </div>
  );
}
