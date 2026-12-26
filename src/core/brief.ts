// The facts for "Today, in short", and the sentences that say them. No model writes any of this.
import type { AppState, Task } from "../contracts/types.ts";
import { impacts } from "./impact.ts";
import { riskOf } from "./risk.ts";

export interface Brief {
  today: string;
  /** What only you can do, with how many tasks wait for it. */
  yours: { title: string; question: string | null; waiting: number } | null;
  dueToday: string[];
  overdue: string[];
  canCall: string[]; // the planner allows it today
  noDate: number;
  open: number;
}

export function briefFacts(s: AppState): Brief {
  const open = s.tasks.filter((t) => t.status === "open");
  const mine = impacts(s.tasks, s.today).find((i) => i.yours);
  const root = open.find((t) => t.id === mine?.rootId);
  const titles = (test: (t: Task) => boolean) => open.filter(test).map((t) => t.title);
  return {
    today: s.today,
    yours: root ? { title: root.title, question: root.question, waiting: mine!.downstream.length } : null,
    dueToday: titles((t) => t.due === s.today),
    overdue: titles((t) => riskOf(s.tasks, s.promises, t.id, s.today).level === "overdue"),
    canCall: titles((t) => s.plan[t.id] === "call_them" || s.plan[t.id] === "remind_them"),
    noDate: open.filter((t) => t.owner === "contact" && t.due === null).length,
    open: open.length,
  };
}

const and = (names: string[], word: string) => {
  const shown = names.length > 3 ? names.slice(0, 3) : names;
  return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} ${word} ${shown.at(-1)}`;
};

/** Short enough to hear in half a minute. English and Hindi are written here, and other languages are translated from English. */
export function briefText(b: Brief, lang: "en-IN" | "hi-IN"): string {
  const en = lang === "en-IN";
  if (b.open === 0) return en ? "Nothing is waiting today." : "आज कुछ बाकी नहीं है।";
  const lines: string[] = [];
  if (b.yours) {
    const { title, question, waiting: n } = b.yours;
    lines.push(en
      ? n ? `${n} ${n === 1 ? "task is" : "tasks are"} waiting for your answer about ${title}.` : `Your answer about ${title} is needed.`
      : n ? `${n} काम आपके जवाब का इंतज़ार कर ${n === 1 ? "रहा है" : "रहे हैं"}: ${title}।` : `आपका जवाब चाहिए: ${title}।`);
    if (question) lines.push(en ? `They asked: ${question}` : `उन्होंने पूछा: ${question}`);
  }
  if (b.overdue.length) lines.push(en ? `Past the promised day: ${and(b.overdue, "and")}.` : `वादे का दिन निकल गया: ${and(b.overdue, "और")}।`);
  if (b.dueToday.length) lines.push(en ? `Promised for today: ${and(b.dueToday, "and")}.` : `आज का वादा: ${and(b.dueToday, "और")}।`);
  if (b.canCall.length) lines.push(en ? `You can call today about ${and(b.canCall, "and")}.` : `आज कॉल कर सकते हैं: ${and(b.canCall, "और")}।`);
  else lines.push(en ? "There is nobody to call today." : "आज किसी को कॉल नहीं करना है।");
  return lines.join(" ");
}
