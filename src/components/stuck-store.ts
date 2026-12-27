// What was in the way of your own answer, and what helped. It stays in this browser and is never sent.
import { read, save } from "./pet/store";

export type Why = "decide" | "words" | "look" | "later" | "mood";
export type Helped = Partial<Record<Why, number>>;
/** The help behind each reason, as you'd remember it. */
export const HELP: Record<Why, string> = {
  decide: "Do raaste dekhe", words: "Unki baat padhi", look: "Do minute diye", later: "Apna time chuna", mood: "Ek line se shuru kiya",
};
const REASONS = Object.keys(HELP) as Why[];

/** Your own order, once you've said three times what helped. Before that it says too little. */
export function inOrder<T extends { why: Why }>(list: T[], helped: Helped): T[] {
  const times = (w: Why) => helped[w] ?? 0;
  return REASONS.reduce((n, w) => n + times(w), 0) < 3 ? list : list.toSorted((a, b) => times(b.why) - times(a.why));
}
export const itHelped = (why: Why) => save((s) => ({ helped: { ...s.helped, [why]: (s.helped[why] ?? 0) + 1 } }));
export const helpedNow = () => read().helped;

const key = (taskId: string) => `tried:${taskId}`;
/** Remembers in this tab which help you opened, so we can ask once after you answer. */
export function tried(taskId: string, why: Why) {
  sessionStorage.setItem(key(taskId), [...new Set([...triedFor(taskId), why])].join());
}
export const triedFor = (taskId: string) =>
  (sessionStorage.getItem(key(taskId)) ?? "").split(",").filter((w): w is Why => REASONS.includes(w as Why));
export const forgetTried = (taskId: string) => sessionStorage.removeItem(key(taskId));

// Pakku can open "Kya rok raha hai?" for a question, on this page or the next one.
const ASK = "kal-pakka-ask-why", asking = "ask-why";
export function askWhy(taskId: string) {
  sessionStorage.setItem(asking, taskId);
  window.dispatchEvent(new Event(ASK));
}
export function onAskWhy(taskId: string, open: () => void) {
  const look = () => {
    if (sessionStorage.getItem(asking) !== taskId) return;
    sessionStorage.removeItem(asking);
    open();
  };
  look();
  window.addEventListener(ASK, look);
  return () => window.removeEventListener(ASK, look);
}
