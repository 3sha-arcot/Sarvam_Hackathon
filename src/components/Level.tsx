"use client";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { useCalm } from "./use-look";

export interface Heard { levels: number[]; since: number }
/** Keeps what the microphone really heard, without drawing the page again each time. */
export function useLevel() {
  const heard = useRef<Heard>({ levels: [], since: 0 });
  const push = useCallback((rms: number) => { heard.current.levels.push(rms); }, []);
  const clear = useCallback(() => { heard.current = { levels: [], since: performance.now() }; }, []);
  return { heard, push, clear };
}
/** Quiet speech is around 0.02 and loud speech around 0.3, so this spreads them out. */
export const loud = (rms: number) => Math.min(1, Math.sqrt(Math.max(0, rms - 0.004)) * 2);

/** What it's hearing right now, as bars, and how long you've been talking. Silence draws a flat line. */
export function Level({ heard, max }: { heard: RefObject<Heard>; max: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [seconds, setSeconds] = useState(0);
  const calm = useCalm();
  useEffect(() => {
    const el = canvas.current!, pen = el.getContext("2d")!;
    const k = Math.min(2, devicePixelRatio);
    el.width = el.clientWidth * k; el.height = el.clientHeight * k;
    const ink = getComputedStyle(el).color;
    const draw = () => {
      setSeconds(Math.floor((performance.now() - heard.current.since) / 1000));
      const { levels } = heard.current;
      const step = 5 * k, n = Math.floor(el.width / step), mid = el.height / 2;
      pen.clearRect(0, 0, el.width, el.height);
      pen.fillStyle = ink;
      if (calm) { // one steady bar that grows and shrinks, and nothing slides
        const now = loud(Math.max(0, ...levels.slice(-6)));
        pen.fillRect(0, mid - 2 * k, Math.max(4 * k, el.width * now), 4 * k);
        return;
      }
      levels.slice(-n).forEach((rms, i, list) => {
        const h = Math.max(1.5 * k, loud(rms) * el.height * 0.94);
        pen.fillRect(el.width - (list.length - i) * step, mid - h / 2, 2.5 * k, h);
      });
    };
    draw();
    const timer = setInterval(draw, calm ? 200 : 40);
    return () => clearInterval(timer);
  }, [heard, calm]);
  return (
    <div dir="ltr" className="flex items-center gap-3">
      <canvas ref={canvas} aria-hidden className="h-10 min-w-0 flex-1 text-thread-ink" />
      <span className="shrink-0 text-sm tabular-nums text-soft" role="timer" aria-live="off">{seconds}s of {max}s</span>
    </div>
  );
}
