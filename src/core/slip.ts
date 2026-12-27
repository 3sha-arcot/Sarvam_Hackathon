// How far finished work usually moved from the first day it was promised for. For the whole board, never for one person.
import type { AppState } from "../contracts/types.ts";

const DAY = 86_400_000;
/** The middle value. With two in the middle, the day between them, rounded down. */
export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = values.toSorted((a, b) => a - b), half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : Math.floor((sorted[half - 1] + sorted[half]) / 2);
}

/** Null until three finished tasks had a promised day: fewer than that says nothing. */
export function usualSlip({ tasks, promises }: Pick<AppState, "tasks" | "promises">): { days: number; tasks: number } | null {
  const moved = tasks.filter((t) => t.status === "done" && t.owner === "contact").flatMap((t) => {
    const days = promises.filter((p) => p.taskId === t.id && p.due).map((p) => p.due!);
    return days.length ? [(Date.parse(days.at(-1)!) - Date.parse(days[0])) / DAY] : [];
  });
  return moved.length < 3 ? null : { days: median(moved)!, tasks: moved.length };
}
