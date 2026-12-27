import { addDays } from "./dates";
import type { timeline } from "./recovery";

export type Timeline = NonNullable<ReturnType<typeof timeline>>;

/** The first prerequisite finishes sooner. Every later step keeps its full duration. */
export function resolveEarlier(plan: Timeline, afterDays: number) {
  const first = plan.bars[0];
  if (plan.bars.length < 2 || !Number.isInteger(afterDays) || afterDays < 0 || afterDays > first.duration) return null;
  const saved = first.duration - afterDays;
  return {
    saved,
    slack: plan.slack + saved,
    finish: addDays(plan.finish, -saved),
    latestResolution: plan.slack + first.duration < 0 ? null : addDays(first.until, plan.slack),
    steps: plan.bars.map(bar => ({ task: bar.task, before: bar.until, after: addDays(bar.until, -saved) })),
  };
}
