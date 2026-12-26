"use client";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { AppState, Task } from "@/contracts/types";
import { Icon, type IconName } from "./icons";
import { TaskLeaf } from "./Leaf";
import { chainOf, layoutMap, walk } from "./map-layout";
import { toneOf } from "./Thread";
import { capital, nextStep, who } from "./words";

const CELL = { w: 236, h: 158 }, PAGE = 90, LEFT = 52; // a page is 64px wide, and its name is beside it
const SCALES = { min: 0.4, max: 1.6 };
const clamp = (n: number) => Math.min(SCALES.max, Math.max(SCALES.min, n));

/** Who waits for whom, all at once. It shows the same tasks as the pages, and changes nothing. */
export function ChainMap({ state, onGo, onOpen }: {
  state: AppState; onGo: (task: Task) => void;
  /** Opens the history. Missing on a server without it. */
  onOpen?: (task: Task) => void;
}) {
  const layout = useMemo(() => layoutMap(state.tasks), [state.tasks]);
  const top = state.tasks.find((t) => t.status === "open" && state.root[t.id]?.id === t.id) ?? state.tasks[0];
  const [picked, setPicked] = useState(top.id);
  const [over, setOver] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [drag, setDrag] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const start = useRef({ x: 0, y: 0, vx: 0, vy: 0, moved: false });
  const wide = layout.columns * CELL.w, high = layout.rows * CELL.h;

  useEffect(() => { // starts with everything in view, and again whenever the frame changes size
    const box = frame.current!;
    const watch = new ResizeObserver(() => setSize({ w: box.clientWidth, h: box.clientHeight }));
    watch.observe(box);
    const wheel = (e: WheelEvent) => { // a pinch on a trackpad, or Ctrl and the wheel. A plain scroll still moves the page
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      zoom(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    };
    box.addEventListener("wheel", wheel, { passive: false });
    return () => { watch.disconnect(); box.removeEventListener("wheel", wheel); };
  }, []);
  const fit = useMemo(() => {
    if (!size.w) return { x: 0, y: 0, k: 1 };
    const k = clamp(Math.min(1, size.w / wide, size.h / high));
    return { k, x: (size.w - wide * k) / 2, y: (size.h - high * k) / 2 };
  }, [size, wide, high]);
  const [seen, setSeen] = useState(fit);
  if (seen !== fit) { setSeen(fit); setView(fit); }

  function zoom(by: number, cx: number, cy: number) {
    setView((v) => { const k = clamp(v.k * by); return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k }; });
  }
  const press = (by: number) => zoom(by, size.w / 2, size.h / 2);

  function down(e: PointerEvent) {
    if (e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false };
    setDrag(true);
  }
  function move(e: PointerEvent) {
    if (!drag) return;
    const s = start.current, dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.moved && Math.hypot(dx, dy) < 5) return; // still a click
    if (!s.moved) { s.moved = true; frame.current?.setPointerCapture(e.pointerId); }
    setView((v) => ({ ...v, x: s.vx + dx, y: s.vy + dy }));
  }
  function key(e: KeyboardEvent, id: string) {
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const to = walk(layout, id, e.key);
    if (!to) return;
    setPicked(to);
    const spot = layout.spots.find((s) => s.id === to)!;
    setView((v) => { // bring it into view if it's off the edge
      const x = v.x + (spot.x + 0.5) * CELL.w * v.k, y = v.y + (spot.y + 0.5) * CELL.h * v.k, m = 90;
      return { ...v, x: v.x + (x < m ? m - x : x > size.w - m ? size.w - m - x : 0), y: v.y + (y < m ? m - y : y > size.h - m ? size.h - m - y : 0) };
    });
    document.getElementById(`map-${to}`)?.focus({ preventScroll: true });
  }

  const bright = chainOf(state.tasks, over ?? picked);
  const spot = new Map(layout.spots.map((s) => [s.id, { x: s.x * CELL.w + LEFT, y: s.y * CELL.h + 30 }]));
  const task = state.tasks.find((t) => t.id === picked) ?? top;
  return (
    <section aria-label="Map of who waits for whom" className="grid overflow-hidden rounded-sheet border-[1.5px] border-line xl:grid-cols-[minmax(0,1fr)_18rem]">
      <div ref={frame} onPointerDown={down} onPointerMove={move} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}
        onClickCapture={(e) => { if (start.current.moved) { e.stopPropagation(); start.current.moved = false; } }}
        style={{ height: `min(${Math.max(340, high + 20)}px, 72vh)` }} className={`relative touch-pan-y overflow-hidden ${drag ? "cursor-grabbing" : "cursor-grab"}`}>
        <div className={`absolute top-0 left-0 origin-top-left ${drag ? "" : "motion-safe:transition-transform motion-safe:duration-300"}`}
          style={{ width: wide, height: high, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <svg aria-hidden width={wide} height={high} className="thread absolute inset-0">
            {layout.threads.map(({ from, to, loop }) => {
              const a = spot.get(from)!, b = spot.get(to)!;
              const d = loop ? `M${a.x - 32} ${a.y + 46}C${a.x - 66} ${a.y + 40} ${b.x - 66} ${b.y + 52} ${b.x - 32} ${b.y + 46}`
                : `M${a.x} ${a.y + PAGE - 8}C${a.x} ${a.y + PAGE + 56} ${b.x} ${b.y - 56} ${b.x} ${b.y + 4}`;
              const tone = toneOf(state, state.tasks.find((t) => t.id === from)!);
              return <path key={from} d={d} stroke={tone === "you" ? "var(--red)" : tone === "past" ? "var(--soft)" : "var(--thread)"}
                strokeWidth={tone === "past" ? 1.75 : 3.25} strokeDasharray={tone === "past" ? "1 7" : undefined}
                className="transition-opacity duration-300" opacity={bright.has(from) && bright.has(to) ? 1 : 0.22} />;
            })}
          </svg>
          {state.tasks.map((t) => {
            const { x, y } = spot.get(t.id)!;
            const on = t.id === task.id;
            return (
              <button key={t.id} id={`map-${t.id}`} tabIndex={on ? 0 : -1} aria-pressed={on} onClick={() => setPicked(t.id)} onFocus={() => setPicked(t.id)} onKeyDown={(e) => key(e, t.id)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setOver(t.id); }} onPointerLeave={() => setOver(null)}
                style={{ left: x - 32, top: y, width: CELL.w - 28 }}
                className="absolute flex cursor-pointer items-center gap-3 rounded-control text-start">
                <TaskLeaf task={t} className={`transition-[opacity,filter] duration-300 ${bright.has(t.id) ? "" : "opacity-78 grayscale"} ${on ? "outline-3 outline-offset-4 outline-foreground" : ""}`} />
                <span className="min-w-0 pt-1 leading-tight font-bold"><bdi className="line-clamp-2">{t.title}</bdi>
                  <span className="mt-0.5 block text-sm font-normal text-soft"><bdi>{t.contactName ?? "You"}</bdi></span></span>
              </button>
            );
          })}
        </div>
        <div className="absolute end-2.5 bottom-2.5 flex flex-col overflow-hidden rounded-control border-[1.5px] border-line bg-paper" onPointerDown={(e) => e.stopPropagation()}>
          {([["plus", "Closer", () => press(1.3)], ["minus", "Further away", () => press(1 / 1.3)], ["fit", "See everything", () => setView(fit)]] as [IconName, string, () => void][]).map(([icon, name, go]) => (
            <button key={name} aria-label={name} title={name} onClick={go} className="grid size-11 cursor-pointer place-items-center border-line -outline-offset-3 not-last:border-b hover:bg-paper-2"><Icon name={icon} /></button>
          ))}
        </div>
      </div>
      <Picked state={state} task={task} onGo={onGo} onOpen={onOpen} />
    </section>
  );
}

/** What the map knows about the page you picked. */
function Picked({ state, task, onGo, onOpen }: { state: AppState; task: Task; onGo: (t: Task) => void; onOpen?: (t: Task) => void }) {
  const waits = state.tasks.filter((t) => t.id !== task.id && t.status === "open" && t.blockedBy === task.id);
  const blocker = state.tasks.find((t) => t.id === task.blockedBy && t.status === "open");
  const said = state.promises.findLast((p) => p.taskId === task.id);
  const root = state.root[task.id];
  const end = root?.id !== task.id && task.status === "open" ? state.tasks.find((t) => t.id === root?.id) : undefined;
  return (
    <div aria-live="polite" className="flex flex-col gap-3 bg-paper px-5 pt-5 pb-4 max-xl:border-t-[1.5px] max-xl:border-line xl:border-s-[1.5px] xl:border-line">
      <div>
        <h2 className="headline text-2xl leading-tight"><bdi>{task.title}</bdi></h2>
        <p className="text-soft"><bdi>{task.contactName ?? "You"}</bdi></p>
      </div>
      {said && <p>“<bdi>{said.words}</bdi>”</p>}
      <p>{nextStep(state, task).line}</p>
      <dl className="flex flex-col gap-1.5 text-sm">
        {blocker && <div><dt className="inline text-soft">Waits for: </dt><dd className="inline font-semibold"><bdi>{blocker.title}</bdi></dd></div>}
        {waits.length > 0 && <div><dt className="inline text-soft">Holds up: </dt><dd className="inline font-semibold"><bdi>{waits.map((t) => t.title).join(", ")}</bdi></dd></div>}
        {end && root.kind === "root" && end.id !== blocker?.id && <div><dt className="inline text-soft">Really held up by: </dt>
          <dd className={`inline font-semibold ${end.owner === "you" ? "text-red-ink" : ""}`}>{end.owner === "you" ? "You" : capital(who(end.contactName))}</dd></div>}
      </dl>
      <div className="mt-auto flex flex-wrap gap-2.5 pt-2">
        <button className="button-line" onClick={() => onGo(task)}>Go to its page</button>
        {onOpen && <button className="button-quiet" onClick={() => onOpen(task)}>History</button>}
      </div>
    </div>
  );
}
