// Says which tasks need a look, and why. Rules only: no score for a person, and no guess about whether work will finish.
import type { Risk, RiskReason } from "../contracts/extras.ts";
import type { PromiseMade, Task } from "../contracts/types.ts";
import { addDays } from "./dates.ts";
import { MAX_CALLS, rootBlocker } from "./planner.ts";

/**
 * The levels, highest first. docs/enhancements/DECISIONS.md has the same table.
 * overdue: the day has passed, and nobody has said it's done.
 * high: due today or tomorrow while still waiting for someone, or nobody can move it but you.
 * attention: no date, a date that moved, or a promise that was missed before.
 * none: we see no problem. That is not a promise that it will be done.
 */
export function riskOf(tasks: Task[], promises: PromiseMade[], taskId: string, today: string): Risk {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const task = byId.get(taskId);
  if (!task || task.status !== "open") return { level: "none", reasons: [] };

  const root = rootBlocker(byId, taskId);
  const blocked = root.id !== taskId || root.kind !== "root";
  const past = promises.filter((p) => p.taskId === taskId);
  const dates = new Set(past.map((p) => p.due).filter((d) => d !== null));
  const missed = past.filter((p) => p.kept === false).length;
  const soon = task.due !== null && task.due >= today && task.due <= addDays(today, 1);

  const reasons: (RiskReason & { level: Risk["level"] })[] = [];
  const say = (level: Risk["level"], code: RiskReason["code"], line: string) => reasons.push({ level, code, line });
  if (task.due !== null && task.due < today) say("overdue", "past_due", "The promised day has passed.");
  if (root.kind === "loop") say("high", "loop", "People are waiting for each other.");
  if (soon && blocked && root.kind !== "loop") say("high", "due_soon_blocked", "It's due very soon, and it still waits for something else.");
  else if (blocked && root.kind !== "loop") say("attention", "blocked", "It waits for something else first.");
  if (task.owner === "you") say("high", "needs_you", "It waits for your answer.");
  else if (task.due === null && !blocked) {
    if (task.calls >= MAX_CALLS) say("high", "out_of_calls", `We've called ${MAX_CALLS} times, so we won't call again.`);
    else say("attention", "no_date", "There is no promised day.");
  }
  if (dates.size > 1) say("attention", "date_moved", `The promised day has changed ${dates.size - 1 === 1 ? "once" : `${dates.size - 1} times`}.`);
  if (missed) say("attention", "missed_before", `${missed === 1 ? "One earlier promise was" : `${missed} earlier promises were`} missed.`);
  if (soon && !blocked) say("none", "due_soon", task.due === today ? "It's due today." : "It's due tomorrow.");

  const order: Risk["level"][] = ["overdue", "high", "attention", "none"];
  const sorted = reasons.toSorted((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
  return { level: sorted[0]?.level ?? "none", reasons: sorted.map(({ code, line }) => ({ code, line })) };
}
