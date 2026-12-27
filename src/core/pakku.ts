import type { AppState, Task } from "../contracts/types.ts";
import { addDays } from "./dates.ts";
import { riskOf } from "./risk.ts";
import { pathTo } from "./recovery.ts";

export const topics = ["deadline", "risk", "next", "blocker", "compare", "other"] as const;
export type Topic = typeof topics[number];

export function sampleTopic(question: string, previous?: Topic): Topic {
  const q = question.toLowerCase();
  if (/what if|delay by|later|earlier|compare|what-if/.test(q)) return "compare";
  if (/risk|late|delay|miss|why|kyu|देर/.test(q)) return "risk";
  if (/who|block|stuck|kaun|kispe|कौन/.test(q)) return "blocker";
  if (/when|finish|ready|date|deadline|kab|कब/.test(q)) return "deadline";
  if (/next|first|should i|kya|कर|now/.test(q)) return "next";
  return /more|again/.test(q) && previous ? previous : "other";
}

export function delayWarning(state: AppState, goal: Task) {
  const path = pathTo(state.tasks, goal.id);
  const tasks = path.problem ? [goal] : path.steps;
  const alerts = tasks.map(task => {
    const risk = riskOf(state.tasks, state.promises, task.id, state.today);
    const history = state.promises.filter(p => p.taskId === task.id);
    const repeated = history.filter(p => p.kept === false).length >= 2 ||
      new Set(history.flatMap(p => p.due ? [p.due] : [])).size >= 3;
    const level = repeated && risk.level === "attention" ? "high" : risk.level;
    return { task, level, reasons: risk.reasons.map(r => r.line) };
  });
  const order = { overdue: 3, high: 2, attention: 1, none: 0 };
  return alerts.sort((a, b) => order[b.level] - order[a.level])[0];
}

/** Compare one editable step against a fixed baseline. Never change a promise. */
export function compare(finish: string, slack: number, wait: number, saved: number) {
  return [0, wait, -saved, wait - saved].map(delta => ({
    finish: addDays(finish, delta), slack: slack - delta,
  }));
}
