"use client";
import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { loud } from "./Level";
import { colourOf, useCalm, useTheme } from "./use-look";

export type Voice = "agent" | "you" | "nobody";
/** The newest loudness of each side, as the call measured it. */
export interface Levels { agent: number; you: number }
export const quiet = (): Levels => ({ agent: 0, you: 0 });

const STRANDS = 5;
/**
 * A loop of thread that shakes with a voice. Turmeric when the agent talks, ink when you do.
 * It's driven only by the sound itself: when it's quiet, the loop hangs still.
 */
export function VoiceRing({ levels, voice, children }: { levels: RefObject<Levels>; voice: Voice; children?: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const calm = useCalm(), theme = useTheme();
  const now = useRef(voice);
  useEffect(() => { now.current = voice; }, [voice]);
  useEffect(() => {
    const el = canvas.current!, pen = el.getContext("2d")!;
    const k = Math.min(2, devicePixelRatio), size = el.clientWidth;
    el.width = el.height = size * k;
    const colour = { agent: colourOf(el, "var(--thread)"), you: colourOf(el, "var(--ink)"), nobody: colourOf(el, "var(--soft)") };
    let level = 0, shown: Voice | "" = "", frame = 0, last = -1;
    const draw = (ms: number) => {
      frame = requestAnimationFrame(draw);
      const who = now.current;
      const target = who === "nobody" ? 0 : loud(levels.current[who]);
      level += (target - level) * (target > level ? 0.4 : 0.12); // quick to rise, slow to settle
      if (level < 0.004) level = 0;
      if (level === last && who === shown && (level === 0 || calm)) return; // nothing changed, so nothing is drawn
      last = level; shown = who;
      const t = calm ? 0 : ms / 1000, r = size * 0.38, mid = size / 2;
      pen.setTransform(k, 0, 0, k, 0, 0);
      pen.clearRect(0, 0, size, size);
      pen.strokeStyle = colour[who];
      for (let s = 0; s < STRANDS; s++) {
        const spread = s / (STRANDS - 1) - 0.5;
        pen.globalAlpha = s === 2 ? 1 : 0.28 + level * 0.3;
        pen.lineWidth = s === 2 ? 3 + level * (calm ? 12 : 2.5) : 1.4;
        pen.beginPath();
        for (let i = 0; i <= 180; i++) {
          const a = (i / 180) * Math.PI * 2;
          const shake = calm ? 0 : level * size * 0.075 * (Math.sin(a * 5 + t * 7 + s) * 0.5 + Math.sin(a * 9 - t * 11 + s * 1.7) * 0.32 + Math.sin(a * 2 + t * 3) * 0.4);
          const at = r + spread * 10 * (1 + level * 2) + shake + Math.sin(a * 3 + s * 2.1) * 1.6;
          pen.lineTo(mid + Math.cos(a) * at, mid + Math.sin(a) * at);
        }
        pen.closePath();
        pen.stroke();
      }
      pen.globalAlpha = 1;
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [levels, calm, theme]);
  return (
    <div className="relative mx-auto grid size-[min(17rem,62vw)] place-items-center">
      <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
      <div className="relative max-w-[58%] text-center">{children}</div>
    </div>
  );
}
