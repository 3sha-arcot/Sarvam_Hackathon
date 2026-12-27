// How the pet feels, and when it speaks up. Plain code decides both, from the time that is left.
import type { AppState } from "@/contracts/types";
import { SNOOZES } from "@/core/pet-copy";

export type Mood = "asleep" | "sleepy" | "happy" | "alert" | "nervous" | "panic" | "late" | "party" | "loved" | "dizzy" | "hanging";

/** One thing the pet keeps an eye on. Your own reminders have a time. A promise has a day, so it counts to 6 pm. */
export interface Item {
  key: string; kind: "reminder" | "promise";
  title: string; who: string | null; words: string | null;
  from: number; due: number; taskId?: string; snoozes?: number;
}
/** `taskId` is set when it's about a question only you can answer. */
export interface Reminder { id: string; text: string; from: number; due: number; taskId?: string; snoozes?: number }
/** Ten more minutes, twice. After that it's a choice, not another ring. */
export const canSnooze = (r: Pick<Reminder, "snoozes">) => (r.snoozes ?? 0) < SNOOZES;
export const snoozed = (r: Reminder, now: number): Reminder => ({ ...r, from: now, due: now + 10 * MIN, snoozes: (r.snoozes ?? 0) + 1 });

export const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const INDIA = 5.5 * HOUR, EVENING = 18 * HOUR, MORNING = 9 * HOUR;

/** Midnight in India at the start of the day that holds `now`. */
export const indianDayStart = (now: number) => Math.floor((now + INDIA) / DAY) * DAY - INDIA;
const daysApart = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / DAY;

/** Open promises with a day. Days count from the board's own today, because the sample story has its own calendar. */
export function promisesOn(state: AppState | null, now: number): Item[] {
  if (!state) return [];
  const start = indianDayStart(now);
  return state.tasks.flatMap((t): Item[] => {
    if (t.status !== "open" || t.owner !== "contact" || !t.due) return [];
    const said = state.promises.findLast((p) => p.taskId === t.id);
    const due = start + daysApart(state.today, t.due) * DAY + EVENING;
    const from = start + daysApart(state.today, said?.saidOn ?? state.today) * DAY + MORNING;
    return [{ key: `${t.id}:${t.due}`, kind: "promise", title: t.title, who: t.contactName, words: said?.words || null, from: Math.min(from, due - HOUR), due, taskId: t.id }];
  });
}
export const remindersAsItems = (list: Reminder[]): Item[] =>
  list.map((r) => ({ key: r.id, kind: "reminder", title: r.text, who: null, words: null, from: r.from, due: r.due, ...(r.taskId && { taskId: r.taskId }), ...(r.snoozes && { snoozes: r.snoozes }) }));

/** The most urgent one first. */
export const byTime = (items: Item[]) => items.toSorted((a, b) => a.due - b.due);

/** It gets more worried as the time runs out. A long job worries it a day before, a short one in its last minutes. */
export function moodFor(item: Pick<Item, "from" | "due">, now: number): Mood {
  const left = item.due - now, share = left / Math.max(item.due - item.from, MIN);
  if (left <= 0) return "late";
  if (share <= 0.1 && left <= HOUR) return "panic";
  if (share <= 0.35 && left <= DAY) return "nervous";
  if (share <= 0.65 && left <= 3 * DAY) return "alert";
  return "happy";
}

/** When it speaks up by itself. After the last one it stays quiet, because nagging helps nobody. */
export function popsFor(item: Item): number[] {
  if (item.kind === "promise") return [item.due - EVENING + MORNING, item.due];
  const soon = item.due - Math.min((item.due - item.from) * 0.35, HOUR);
  return [...(item.due - item.from >= 3 * MIN ? [soon] : []), item.due, item.due + 10 * MIN, item.due + 30 * MIN];
}
/** How many of those moments have passed. If the pet was away for several, it still speaks only once. */
export const popsPassed = (item: Item, now: number) => popsFor(item).filter((t) => t <= now).length;

/** "42 sec", "12 min", "3 ghante", "2 din". Days are counted on the calendar in India, so just after midnight "kal" is still 1 din away. */
export function leftWords(due: number, now: number): string {
  const left = Math.abs(due - now);
  if (left < MIN) return `${Math.max(1, Math.ceil(left / 1000))} sec`;
  if (left < HOUR) return `${Math.round(left / MIN)} min`;
  const hours = Math.round(left / HOUR);
  if (hours < 24) return `${hours} ${hours === 1 ? "ghanta" : "ghante"}`;
  return `${Math.max(1, Math.abs(indianDayStart(due) - indianDayStart(now)) / DAY)} din`;
}

/** Left alone, it makes its bed and then sleeps in it. At night it doesn't wait long. */
export type Rest = "making" | "in";
const MAKING = 3000;
export function restFor(idle: number, night: boolean): Rest | null {
  const start = night ? 20_000 : 3 * MIN;
  return idle < start ? null : bedAfter(idle - start);
}
/** The same, from the moment it's sent to bed. */
export const bedAfter = (ms: number): Rest => (ms < MAKING ? "making" : "in");

/** Deep in the night there is nothing to chase. */
export const isNight = (now: number) => {
  const hour = Math.floor((now - indianDayStart(now)) / HOUR);
  return hour >= 23 || hour < 6;
};
