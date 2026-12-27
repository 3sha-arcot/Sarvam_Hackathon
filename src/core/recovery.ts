import type { AppState, Task } from "../contracts/types.ts";
import { addDays } from "./dates.ts";

/** A task has at most one prerequisite, so the critical path to a selected
 * deliverable is its unfinished chain. A duration is elapsed calendar days. */
export function pathTo(tasks: Task[], id: string) {
  const byId = new Map(tasks.map(t => [t.id, t]));
  const seen = new Set<string>();
  const steps: Task[] = [];
  let next: string | null = id;
  while (next) {
    if (seen.has(next)) return { problem: "loop", steps: [] } as const;
    seen.add(next);
    const task = byId.get(next);
    if (!task || task.status === "stopped") return { problem: "blocked", steps: [] } as const;
    if (task.status === "done") break;
    steps.unshift(task);
    next = task.blockedBy;
  }
  return { problem: null, steps } as const;
}

/** How much of a chain is finished. Only real steps count. `pathTo` leaves the finished ones out. */
export function progressOf(tasks: Task[], id: string): { done: number; all: number } {
  const seen = new Set<string>();
  let done = 0;
  for (let t = tasks.find(x => x.id === id); t && !seen.has(t.id); t = tasks.find(x => x.id === t!.blockedBy)) {
    seen.add(t.id);
    if (t.status === "done") done++;
  }
  return { done, all: seen.size };
}

export function forecast(today: string, target: string, steps: readonly Task[], days: Record<string, string>) {
  if (!steps.length || !/^\d{4}-\d\d-\d\d$/.test(target) || !Number.isFinite(Date.parse(target)) ||
      addDays(target, 0) !== target || target < today) return null;
  let total = 0;
  for (const task of steps) {
    const value = days[task.id];
    if (!value || !/^\d{1,3}$/.test(value) || Number(value) > 365) return null;
    total += Number(value);
  }
  const finish = addDays(today, total);
  const slack = (Date.parse(target) - Date.parse(finish)) / 86400000;
  return { finish, slack, latestStart: addDays(target, -total), delayed: addDays(finish, 2) };
}

export function report({ promises, tasks }: AppState) {
  const kept = promises.filter(p => p.kept === true).length;
  const missed = promises.filter(p => p.kept === false).length;
  const open = tasks.filter(t => t.status === "open");
  const dates = new Map<string, Set<string>>();
  for (const p of promises) {
    if (!p.due) continue;
    const history = dates.get(p.taskId) ?? new Set<string>();
    history.add(p.due);
    dates.set(p.taskId, history);
  }
  const rescheduled = [...dates.values()].filter(history => history.size > 1).length;
  return { kept, missed, rescheduled, unverified: promises.length - kept - missed,
    decisions: open.filter(t => t.owner === "you" && !t.answer).length,
    waiting: open.filter(t => open.some(parent => parent.id === t.blockedBy)).length };
}

export interface RecoveryAdvice {
  sample: boolean;
  /** Sarvam's answer couldn't be used, so this tip is the app's own. */
  plain?: true;
  focus: number;
  suggestion: string;
  reason: string;
}

/** The browser sends only the assumptions. Titles and dependencies come from the owner's board. */
export function scenario(state: AppState, steps: readonly Task[], target: string, days: Record<string, string>) {
  return {
    today: state.today, target,
    steps: steps.map(t => ({ id: t.id, days: days[t.id], due: t.due, action: state.plan[t.id] })),
  };
}

/** The board uses elapsed days. A zero-day decision is a milestone. */
export function timeline(today: string, target: string, steps: readonly Task[], days: Record<string, string>) {
  const plan = forecast(today, target, steps, days);
  if (!plan) return null;
  let elapsed = 0;
  const bars = steps.map(task => {
    const start = elapsed;
    const duration = Number(days[task.id]);
    elapsed += duration;
    return { task, start, duration, from: addDays(today, start), until: addDays(today, elapsed) };
  });
  const deadline = elapsed + plan.slack;
  return { ...plan, bars, deadline, span: Math.max(1, deadline, elapsed) };
}
