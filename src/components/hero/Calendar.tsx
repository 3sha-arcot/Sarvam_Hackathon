"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Icon } from "../icons";
import { T, useWords } from "../Locale";
import { useCalm, useTheme } from "../use-look";
import type { CopyKey } from "../copy";
import { FACES } from "./faces";
import type { Scene } from "./scene";

const LINES: CopyKey[] = ["face1", "face2", "face3", "face4", "face5"];
const FIRST_WAIT = 2200, NEXT_WAIT = 3600;

/**
 * A calendar you can tear. The plain page is always there, so it works without WebGL and without motion.
 * The 3D one loads after the words can be read, and draws on a canvas behind them.
 */
export function Calendar() {
  const wall = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const [page, setPage] = useState(0);
  const [deep, setDeep] = useState(false); // the 3D page has taken over
  const [playing, setPlaying] = useState(true); // it tears by itself until you do something, or until it's you
  const calm = useCalm();
  const theme = useTheme();
  const { t } = useWords();
  const now = useRef(0);
  useEffect(() => { now.current = page; }, [page]);

  useEffect(() => {
    if (calm) return;
    let gone = false, seen = true, made: Scene | null = null;
    // A new canvas each time, because one that gave its graphics card back can't have it again.
    const el = document.createElement("canvas");
    el.className = "size-full";
    wall.current!.append(el);
    const start = async () => {
      const [{ createScene }] = await Promise.all([import("./scene"), document.fonts.ready]);
      if (gone) return;
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      const set = document.documentElement.dataset.theme;
      made = createScene(el, anchor.current!, {
        faces: FACES, first: now.current, family: getComputedStyle(document.body).fontFamily, night: set ? set === "dark" : dark,
        onPage: setPage, onDead: () => { scene.current = null; setDeep(false); },
      });
      scene.current = made;
      made?.setAwake(seen);
      setDeep(!!made);
    };
    // Safari has no requestIdleCallback.
    const idle = "requestIdleCallback" in window;
    const later = idle ? requestIdleCallback(() => void start().catch(() => {}), { timeout: 1500 }) : setTimeout(() => void start().catch(() => {}), 300) as unknown as number;
    const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; made?.setAwake(seen); });
    sight.observe(anchor.current!);
    const lean = (e: globalThis.PointerEvent) => { if (e.pointerType === "mouse") made?.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); };
    window.addEventListener("pointermove", lean, { passive: true });
    return () => {
      gone = true;
      if (idle) cancelIdleCallback(later); else clearTimeout(later);
      sight.disconnect();
      window.removeEventListener("pointermove", lean);
      made?.destroy();
      el.remove();
      scene.current = null;
      setDeep(false);
    };
  }, [calm]);
  useEffect(() => { // the lamp follows the theme
    const system = matchMedia("(prefers-color-scheme: dark)");
    const set = () => scene.current?.setNight(theme === "system" ? system.matches : theme === "dark");
    set();
    system.addEventListener("change", set);
    return () => system.removeEventListener("change", set);
  }, [theme, deep]);

  const tear = () => { if (scene.current) scene.current.tear(); else setPage((p) => (p + 1) % FACES.length); };
  const auto = playing && !calm && FACES[page].look !== "you" && page < 4;
  useEffect(() => {
    if (!auto || !deep) return;
    const timer = setTimeout(() => { scene.current?.tear(); }, page === 0 ? FIRST_WAIT : NEXT_WAIT);
    return () => clearTimeout(timer);
  }, [auto, deep, page]);

  // Pulling a corner. Across and up both count, because that's how a hand does it.
  const grab = useRef<{ x: number; y: number } | null>(null);
  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    setPlaying(false);
    if (!scene.current) return;
    grab.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!grab.current) return;
    const box = anchor.current!.getBoundingClientRect();
    scene.current?.pull(Math.hypot(e.clientX - grab.current.x, e.clientY - grab.current.y) / (box.height * 1.15));
  }
  function up(e: PointerEvent) {
    const from = grab.current;
    grab.current = null;
    if (!from) return;
    if (e.type === "pointerup" && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) { scene.current?.pull(0); scene.current?.pull(null); tear(); }
    else scene.current?.pull(null);
  }

  return (
    <>
      <div ref={wall} aria-hidden className={`pointer-events-none absolute inset-0 -z-1 size-full transition-opacity duration-500 ${deep ? "" : "opacity-0"}`} />
      <div className="flex flex-col items-center">
        <div ref={anchor} aria-hidden onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          className="relative mt-[calc(var(--page)*0.62)] aspect-[640/744] w-(--page) cursor-grab touch-pan-y select-none active:cursor-grabbing">
          <div className={`absolute inset-0 transition-opacity duration-300 ${deep ? "opacity-0" : ""}`}><Plain face={page} /></div>
        </div>
        <div className="relative mt-[calc(var(--page)*0.34)] flex w-full max-w-sm flex-col items-center gap-3 text-center">
          <p aria-live={auto ? "off" : "polite"} className="flex min-h-[3.2em] items-start text-lg leading-snug font-semibold text-balance"><span key={page} className="motion-safe:animate-arrive"><T k={LINES[page]} /></span></p>
          <div className="flex items-center gap-1.5">
            <button type="button" className="button-line" onClick={() => { setPlaying(false); tear(); }} title={t("tearHint")}><T k="tear" /></button>
            {auto && deep && <button type="button" aria-label={t("tearStop")} title={t("tearStop")} onClick={() => setPlaying(false)} className="grid size-11 cursor-pointer place-items-center rounded-control text-soft hover:text-foreground"><Icon name="pause" /></button>}
          </div>
        </div>
      </div>
    </>
  );
}

/** The same calendar in plain CSS, for the first moment, for less motion, and for computers without WebGL. Its sizes match scene.ts and faces.ts. */
function Plain({ face }: { face: number }) {
  const { strip, word, foot, look } = FACES[face];
  const [bar, ink] = look === "you" ? ["bg-red", "text-red"] : look === "date" ? ["bg-foreground", "text-foreground"] : ["bg-blank", "text-faint"];
  return (
    <div dir="ltr" lang="hi-Latn" className="leaf absolute inset-0 text-center leading-none text-[length:var(--page)]">
      <svg viewBox="0 0 100 40" className="absolute bottom-[calc(100%+0.33em)] left-1/2 w-[0.68em] -translate-x-1/2 overflow-visible">
        <path d="M0 42 50 2 100 42" fill="none" stroke="#d9920a" strokeWidth="1.5" /><circle cx="50" cy="2" r="3.6" fill="#5c6166" />
      </svg>
      <div className="absolute top-[-0.35em] left-[-0.06em] h-[1.68em] w-[1.12em] bg-[#1f5048] shadow-held">
        <span className="absolute inset-[0.026em] border-[0.011em] border-[#d9920a]" />
        <p lang="en" className="headline absolute inset-x-0 top-[1.2em] text-[0.158em] leading-none text-[#f3e9cf]">KAL PAKKA</p>
      </div>
      <div className="absolute inset-0 overflow-hidden rounded-[2px] bg-paper shadow-[0_3px_0_var(--paper-2),0_4px_0_var(--line)]">
        <p className={`flex h-[16%] items-center justify-center pt-[0.012em] text-on-ink ${bar}`}><span className="text-[0.11em] font-bold">{strip}</span></p>
        <p className={`absolute inset-x-0 top-[53.5%] -translate-y-1/2 font-extrabold [font-stretch:75%] ${ink} ${word.length > 4 ? "text-[0.42em]" : word.length > 3 ? "text-[0.46em]" : "text-[0.59em]"}`}>{word}</p>
        <p className="absolute inset-x-0 bottom-[1.4em] text-[0.06em] font-medium text-soft">{foot}</p>
      </div>
    </div>
  );
}
