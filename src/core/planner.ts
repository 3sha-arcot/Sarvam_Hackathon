import type { Action, Outcome, Reply, Task } from "../contracts/types.ts";
import { addDays } from "./dates.ts";

export const MAX_CALLS = 3;

/** Follows the chain to the task that is really holding things up. */
export function rootBlocker(tasks: Map<string, Task>, id: string):
  { kind: "root" | "loop" | "stuck"; id: string } {
  const seen = new Set<string>();
  let current = id;
  while (true) {
    if (seen.has(current)) return { kind: "loop", id: current };
    seen.add(current);
    const task = tasks.get(current)!;
    if (task.status === "stopped") return { kind: "stuck", id: current };
    const next = task.blockedBy ? tasks.get(task.blockedBy) : undefined;
    if (!next || next.status === "done") return { kind: "root", id: current };
    current = next.id;
  }
}

/** What to do about one task today. */
export function planToday(tasks: Map<string, Task>, id: string, today: string): Action {
  const task = tasks.get(id)!;
  if (task.status !== "open") return "nothing";
  const root = rootBlocker(tasks, id);
  if (root.kind !== "root") return "hand_back";
  if (root.id !== id) return "wait_for_blocker";
  if (task.owner === "you") {
    return task.due === null || task.due <= today ? "ask_you_for_input" : "wait";
  }
  if (task.due !== null && task.due <= today) return "ask_you_if_done";
  if (task.lastCall === today) return "wait"; // one call a day at most
  if (task.due === null) return task.calls < MAX_CALLS ? "call_them" : "hand_back";
  if (task.nudgeOk && task.due === addDays(today, 1) && task.calls < MAX_CALLS) {
    return "remind_them";
  }
  return "wait";
}

/** What a reply means. `p` is Prism's probability for that reply type. */
export function handleReply(reply: Reply, p: number, date: string | null): Outcome {
  if (reply === "opt_out") return "never_call_again"; // obeyed even if unsure
  if (p < 0.75) return "check_with_you";
  if (reply === "firm") return date ? "save_new_date" : "try_again_later";
  if (reply === "blocked") return "ask_who_is_blocking";
  if (reply === "done") return "confirm_with_you";
  if (reply === "refused") return "tell_you";
  return "try_again_later";
}

/** Only a firm reply with a resolved, non-past date can produce save_new_date. */
export function gameResult(outcome: Outcome): "pinned_down" | "escaped" | null {
  if (outcome === "check_with_you") return null;
  return outcome === "save_new_date" ? "pinned_down" : "escaped";
}
