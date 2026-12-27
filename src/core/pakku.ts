import type { AppState, Task } from "../contracts/types.ts";
import { boardAnswer, boardTopics, isBoardTopic } from "./board-questions.ts";
import { addDays } from "./dates.ts";
import { riskOf } from "./risk.ts";
import { pathTo, type forecast } from "./recovery.ts";

export const topics = ["deadline", "risk", "next", "blocker", "compare", "other", ...boardTopics] as const;
export type Topic = typeof topics[number];

export function sampleTopic(question: string, previous?: Topic): Topic {
  const q = question.toLowerCase();
  if (/biggest|most work|sabse bada|सबसे बड़ा|all projects|saare kaam/.test(q) && /block|stuck|kaun|who|कौन|रुका/.test(q)) return "boardBlocker";
  if (/overdue|past due|late tasks|late hai|लेट है/.test(q)) return "boardLate";
  if (/due today|today.*due|aaj.*(due|kaam)|आज.*काम/.test(q)) return "boardToday";
  if (/waiting (on|for) me|need(s)? my (input|answer)|mere pe|mujhpe|मेरे जवाब/.test(q)) return "boardMine";
  if (/no date|undated|without.*date|date nahi/.test(q)) return "boardUndated";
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

export function margin(days: number) {
  return days === 0 ? "On target" : `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days < 0 ? "late" : "early"}`;
}

export function pakkuAnswer(state: AppState, goal: Task, topic: Topic, plan: ReturnType<typeof forecast>) {
  if (isBoardTopic(topic)) return boardAnswer(state, topic).text;
  const first = pathTo(state.tasks, goal.id).steps[0];
  const risk = delayWarning(state, goal);
  const warnings = risk.reasons.join(" ") || "No current warning. Completion still needs confirmation.";
  const date = (iso: string) => new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(iso + "T00:00:00Z"));
  if (topic === "risk") return `${risk.task.title} · ${warnings}`;
  if (topic === "deadline") return plan
    ? `Your estimate finishes on ${date(plan.finish)}. ${margin(plan.slack)}.`
    : (goal.due ? `The promised date is ${date(goal.due)}. ` : "No confirmed date. ") + "Add a target and step durations below to estimate completion.";
  if (topic === "compare") return plan ? `A two-day delay would move the finish to ${date(plan.delayed)}. Use What if below to try other changes.` : "Set a target and enter days for each step to compare alternatives below.";
  if (topic === "other") return "I can explain this task’s dates, blockers, risks and next step. I can’t make changes.";
  if (!first) return warnings;
  if (topic === "blocker") return first.owner === "you" ? `You are. “${first.question || first.title}” needs your answer first.` :
    first.id !== goal.id ? `“${first.title}”${first.contactName ? ` (${first.contactName})` : ""} has to be finished first.` : "Nothing else has to be finished first.";
  const action = state.plan[first.id];
  if (action === "ask_you_if_done") return `Check whether “${first.title}” is already done before following up.`;
  if (action === "wait") return `Wait on “${first.title}” for now. The board allows no follow-up right now.`;
  if (action === "ask_you_for_input") return first.question || `Resolve “${first.title}” first.`;
  return `Review “${first.title}” first. The board shows the actions available for it.`;
}
