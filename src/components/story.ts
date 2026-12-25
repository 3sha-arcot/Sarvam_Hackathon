// Helps someone play the sample story: when to skip ahead, and what to say on a call.
import type { AppState, Task } from "@/contracts/types";
import { addDays } from "@/core/dates";

/** The next day on which something can happen, or null if nothing is waiting for a day. */
export function nextDay(s: AppState): string | null {
  const days = s.tasks.filter((t) => s.plan[t.id] === "wait").map((t) => {
    if (!t.due || t.due <= s.today) return addDays(s.today, 1); // called today, so we can call again tomorrow
    const before = addDays(t.due, -1);
    return t.nudgeOk && before > s.today ? before : t.due; // they agreed to a reminder the day before
  });
  return days.length ? days.toSorted()[0] : null;
}

/** Is there nothing you could do today? A task that comes back to you has something to decide. */
export const nothingToday = (s: AppState) =>
  Object.values(s.plan).every((a) => a === "wait" || a === "wait_for_blocker" || a === "nothing");

/** Answers to try, so nobody has to make one up. The first one moves the story on. */
export function linesToTry(task: Task): string[] {
  if (task.answer) return ["Achha, theek hai. Parso tak kar dunga.", "Haan haan, ho jayega."];
  if (/wiring|electric|bijli/i.test(task.title)) return ["Switch kahan lagane hain, kisi ne bataya hi nahi.", "Parso tak pakka kar dunga."];
  if (/cabinet|kitchen|cupboard/i.test(task.title)) return ["Wiring hi nahi hui, main kaise lagaun?", "Haan haan, ho jayega."];
  return ["Parso tak pakka de dunga.", "Haan haan, ho jayega.", "Woh toh ho gaya."];
}
