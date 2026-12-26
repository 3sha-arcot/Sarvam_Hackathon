// Where each task goes on the map. What you want is at the top, and what holds it up hangs below it.
import type { Task } from "@/contracts/types";

type Node = Pick<Task, "id" | "blockedBy">;
export interface Spot { id: string; /** Columns and rows, not pixels. */ x: number; y: number }
export interface MapLayout {
  spots: Spot[];
  /** Thread from a task to the one it waits for. `loop` closes a circle, so it's drawn round the side. */
  threads: { from: string; to: string; loop: boolean }[];
  columns: number; rows: number;
}

/** Everybody waits for at most one task, so each group is a tree, once a circle is cut in one place. */
export function layoutMap(tasks: Node[]): MapLayout {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const next = (t: Node) => (t.blockedBy !== null && t.blockedBy !== t.id ? byId.get(t.blockedBy) : undefined);
  const cut = new Set<string>(); // the task whose thread closes a circle
  const known = new Set<string>();
  for (const start of tasks) {
    const path = new Set<string>();
    let t: Node | undefined = start;
    while (t && !known.has(t.id)) { path.add(t.id); known.add(t.id); t = next(t); }
    if (t && path.has(t.id)) {
      let end = t;
      while (next(end) !== t) end = next(end)!;
      cut.add(end.id);
    }
  }
  const above = new Map<string, Node[]>(); // who waits for this one
  for (const t of tasks) {
    const to = next(t);
    if (to && !cut.has(t.id)) above.set(to.id, [...(above.get(to.id) ?? []), t]);
  }
  const spots: Spot[] = [];
  let column = 0, rows = 0;
  const depth = (t: Node): number => 1 + Math.max(0, ...(above.get(t.id) ?? []).map(depth));
  function place(t: Node, y: number): number {
    const waiting = above.get(t.id) ?? [];
    const xs = waiting.map((w) => place(w, y - 1));
    const x = xs.length ? (xs[0] + xs.at(-1)!) / 2 : column++;
    spots.push({ id: t.id, x, y });
    return x;
  }
  for (const root of tasks.filter((t) => !next(t) || cut.has(t.id))) {
    const height = depth(root);
    rows = Math.max(rows, height);
    place(root, height - 1);
  }
  return {
    spots, columns: column, rows,
    threads: tasks.flatMap((t) => { const to = next(t); return to ? [{ from: t.id, to: to.id, loop: cut.has(t.id) }] : []; }),
  };
}

/** This task, everything it waits for, and everything that waits for it. */
export function chainOf(tasks: Node[], id: string): Set<string> {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const chain = new Set<string>();
  for (let t = byId.get(id); t && !chain.has(t.id); t = byId.get(t.blockedBy ?? "")) chain.add(t.id);
  const up = [id];
  while (up.length) {
    const to = up.pop();
    for (const t of tasks) if (t.blockedBy === to && !chain.has(t.id)) { chain.add(t.id); up.push(t.id); }
  }
  return chain;
}

/** Where an arrow key goes: down the thread, up the thread, or to the nearest page beside this one. */
export function walk(layout: MapLayout, from: string, key: string): string | null {
  const here = layout.spots.find((s) => s.id === from);
  if (!here) return null;
  const near = (list: Spot[]) => list.toSorted((a, b) => Math.abs(a.x - here.x) - Math.abs(b.x - here.x))[0]?.id ?? null;
  if (key === "ArrowDown") return layout.threads.find((t) => t.from === from)?.to ?? null;
  if (key === "ArrowUp") return layout.threads.find((t) => t.to === from && !t.loop)?.from ?? null;
  const side = layout.spots.filter((s) => (key === "ArrowLeft" ? s.x < here.x : s.x > here.x));
  return near(side.filter((s) => s.y === here.y)) ?? near(side);
}
