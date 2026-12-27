import type { AppState } from "../contracts/types.ts";
import { addDays } from "./dates.ts";

export interface Timing { wait: number; choice: string; reduction: number }
export const defaultTiming: Timing = { wait: 2, choice: "", reduction: 1 };

export interface SavedPlan {
  timing: Timing;
  name: string;
  goal: string;
  target: string;
  savedOn: string;
  finish: string;
  days: Record<string, string>;
}

/** Current outcomes grouped by the day each promise was made, not the day it was checked. */
export function week(state: AppState) {
  const rows = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(state.today, i - 6);
    const promises = state.promises.filter(p => p.saidOn === day);
    const kept = promises.filter(p => p.kept === true).length;
    const missed = promises.filter(p => p.kept === false).length;
    return { day, total: promises.length, kept, missed, pending: promises.length - kept - missed };
  });
  return {
    rows, start: rows[0].day, end: state.today, sample: state.kind !== "own",
    totals: rows.reduce((a, b) => ({ total: a.total + b.total, kept: a.kept + b.kept,
      missed: a.missed + b.missed, pending: a.pending + b.pending }), { total: 0, kept: 0, missed: 0, pending: 0 }),
  };
}

export function csv(data: ReturnType<typeof week>) {
  const source = data.sample ? "Sample" : "Personal";
  return ["Board,Promised on,Promises,Kept,Missed,Unverified",
    ...[...data.rows, { day: "Total", ...data.totals }].map(r =>
      [source, r.day, r.total, r.kept, r.missed, r.pending].join(","))].join("\r\n") + "\r\n";
}
