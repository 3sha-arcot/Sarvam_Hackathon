// How long people usually wait for your answers. Only you see it.
import { median } from "./slip.ts";

interface Moment { taskId: string; type: string; storyDay: string }

/** Days from the moment something started waiting for you until you answered. Null until you've answered twice. */
export function usualWait(events: Moment[]): { days: number; answers: number } | null {
  const waited = events.filter((e) => e.type === "answer_approved").flatMap((done) => {
    const asked = events.find((e) => e.taskId === done.taskId && e.type === "task_added");
    return asked ? [Math.max(0, (Date.parse(done.storyDay) - Date.parse(asked.storyDay)) / 86_400_000)] : [];
  });
  return waited.length < 2 ? null : { days: median(waited)!, answers: waited.length };
}
