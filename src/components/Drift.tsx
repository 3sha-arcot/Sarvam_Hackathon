"use client";
import { useEffect, useRef } from "react";
import { colourOf, useAir, useCalm, useTheme } from "./use-look";

interface Bit { x: number; y: number; size: number; speed: number; sway: number; spin: number; at: number; push: number; show: number; shape: number[]; tone: number }

const WORDS = "h1,h2,h3,p,li,label,figure,a,button,video,input,textarea,select";

/**
 * Bits of torn calendar in the light, or snow. It sits behind everything, never catches a click, and fades out before it reaches any words.
 * It sleeps when the tab is hidden, when a window is open, and when you ask for less motion.
 */
export function Drift() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const air = useAir(), calm = useCalm(), theme = useTheme();
  useEffect(() => {
    if (calm) return;
    const el = canvas.current!, pen = el.getContext("2d")!;
    const snow = air === "snow";
    const weak = (navigator.hardwareConcurrency ?? 8) <= 4;
    const tones = [colourOf(el, "var(--leaf-lit)"), colourOf(el, "var(--thread)"), colourOf(el, "var(--dado)")];
    let w = 0, h = 0, frame = 0, last = 0;
    let bits: Bit[] = [], words: DOMRect[] = [], looked = 0;
    const pointer = { x: -999, y: -999 };
    const make = (anywhere: boolean): Bit => ({
      x: Math.random() * w, y: anywhere ? Math.random() * h : -20,
      size: snow ? 1.2 + Math.random() * 2.6 : 4 + Math.random() * 6, speed: snow ? 14 + Math.random() * 26 : 11 + Math.random() * 17,
      sway: 8 + Math.random() * 22, spin: 0.35 + Math.random() * 0.9, at: Math.random() * 50, push: 0, show: 0,
      shape: Array.from({ length: 6 }, () => 0.72 + Math.random() * 0.42), tone: Math.random() < 0.72 ? 0 : Math.random() < 0.6 ? 1 : 2,
    });
    const size = () => {
      w = el.clientWidth; h = el.clientHeight;
      const k = Math.min(1.5, devicePixelRatio);
      el.width = w * k; el.height = h * k;
      pen.setTransform(k, 0, 0, k, 0, 0);
      const n = Math.round(Math.min(snow ? 70 : 30, (w * h) / (snow ? 15_000 : 38_000)) * (weak ? 0.5 : 1));
      bits = Array.from({ length: n }, () => make(true));
    };
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 30) return; // about 30 a second is plenty for something this slow
      const step = last ? Math.min(0.06, (now - last) / 1000) : 0.03;
      last = now;
      if (now - looked > 350) { // where the words are now
        looked = now;
        // Measuring a part the browser has skipped would make it draw that part, and fetch its font.
        words = Array.from(document.querySelectorAll(WORDS)).filter((e) => e.checkVisibility?.({ contentVisibilityAuto: true }) ?? true)
          .map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.bottom > -20 && r.top < h + 20);
      }
      pen.clearRect(0, 0, w, h);
      bits.forEach((b, i) => {
        b.at += step;
        const dx = b.x - pointer.x, dy = b.y - pointer.y, near = Math.hypot(dx, dy);
        if (near < 110) b.push += (dx / (near || 1)) * (110 - near) * step * 2.4;
        b.push *= 1 - Math.min(1, step * 1.6);
        b.y += b.speed * step;
        b.x += (Math.cos(b.at * 0.6) * b.sway * 0.55 + b.push) * step;
        if (b.y > h + 20 || b.x < -40 || b.x > w + 40) { bits[i] = make(false); return; }
        const over = words.some((r) => b.x > r.left - 26 && b.x < r.right + 26 && b.y > r.top - 26 && b.y < r.bottom + 20);
        b.show += ((over ? 0 : 1) - b.show) * Math.min(1, step * (over ? 5 : 1.2));
        if (b.show < 0.02) return;
        if (snow) {
          pen.globalAlpha = 0.85 * b.show;
          pen.fillStyle = tones[0];
          pen.beginPath(); pen.arc(b.x, b.y, b.size, 0, 7); pen.fill();
          return;
        }
        const flat = Math.cos(b.at * b.spin * 2); // it turns over as it falls, and catches the light
        pen.save();
        pen.translate(b.x, b.y);
        pen.rotate(b.at * b.spin * 0.5);
        pen.scale(1, 0.18 + Math.abs(flat) * 0.82);
        pen.globalAlpha = (0.5 + Math.abs(flat) * 0.42) * b.show;
        pen.fillStyle = tones[b.tone];
        pen.beginPath();
        b.shape.forEach((r, k) => { const a = (k / 6) * Math.PI * 2; pen.lineTo(Math.cos(a) * r * b.size, Math.sin(a) * r * b.size); });
        pen.fill();
        pen.restore();
      });
      pen.globalAlpha = 1;
    };
    const wake = () => {
      const should = !document.hidden && !document.querySelector("dialog[open]");
      if (should && !frame) { last = 0; frame = requestAnimationFrame(draw); }
      if (!should && frame) { cancelAnimationFrame(frame); frame = 0; }
    };
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") { pointer.x = e.clientX; pointer.y = e.clientY; } };
    size(); wake();
    const sizes = new ResizeObserver(size), windows = new MutationObserver(wake);
    sizes.observe(el);
    windows.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(frame); sizes.disconnect(); windows.disconnect();
      document.removeEventListener("visibilitychange", wake); window.removeEventListener("pointermove", move);
    };
  }, [air, calm, theme]);
  return !calm && <canvas ref={canvas} aria-hidden className="pointer-events-none fixed inset-0 -z-2 size-full" />;
}
