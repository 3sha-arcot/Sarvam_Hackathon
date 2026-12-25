// Every line the board can say. The list is in docs/SCREENS.md.
import type { AppState, Task } from "@/contracts/types";

export type Act = "call" | "remind" | "done" | "not_done" | "answer";
export interface Step { line: string; acts: { act: Act; label: string }[] }

const at = (iso: string) => new Date(iso + "T00:00:00Z");
const format = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(at(iso));

/** "Wednesday 30 December" */
export const longDate = (iso: string) => format(iso, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
export const dayNumber = (iso: string) => String(at(iso).getUTCDate());
export const monthName = (iso: string, size: "long" | "short") => format(iso, { month: size });
/** As it’s said in Hindi, short enough for a calendar page. */
export const dayName = (iso: string) =>
  ["Ravi", "Som", "Mangal", "Budh", "Guru", "Shukra", "Shani"][at(iso).getUTCDay()];

const JOBS = /^(ac |car |bike |auto )?(carpenter|electrician|tailor|plumber|painter|mechanic|mason|welder|cook|driver|cleaner|contractor|designer|shopkeeper|technician|repair person|supplier|vendor|printer|photographer|decorator|caterer)$/i;

/** "the carpenter", but "Suresh" stays "Suresh". */
export function who(name: string | null): string {
  if (!name) return "them";
  return JOBS.test(name.trim()) ? `the ${name.trim().toLowerCase().replace(/^ac /, "AC ")}` : name.trim();
}
export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

const find = (s: AppState, id: string | null) => s.tasks.find((t) => t.id === id);

function handBack(s: AppState, task: Task): string {
  const root = s.root[task.id];
  const blocker = find(s, root.id);
  if (root.kind === "loop") {
    const other = find(s, task.blockedBy);
    return `${capital(who(task.contactName))} and ${who(other?.contactName ?? null)} are waiting for each other. ` +
      "Someone has to go first, and only you can say who.";
  }
  if (root.kind === "stuck") return `We can’t call ${who(blocker?.contactName ?? null)} again, so this one needs you.`;
  return `We called ${task.calls} times and got no date. This one needs you.`;
}

/** The one thing that happens next for a task. The planner decided it, and this only says it. */
export function nextStep(s: AppState, task: Task): Step {
  const them = who(task.contactName);
  const say = (line: string, ...acts: Step["acts"]): Step => ({ line, acts });
  switch (s.plan[task.id]) {
    case "wait":
      if (task.due && task.due > s.today) return say(`We’ll check on ${longDate(task.due)}.`);
      return say(`We called ${them} today. One call a day is the limit.`);
    case "wait_for_blocker": {
      const blocker = find(s, task.blockedBy);
      return say(blocker?.owner === "you" ? "Waiting for you, so we won’t call."
        : `Waiting for ${who(blocker?.contactName ?? null)}, so we won’t call.`);
    }
    case "call_them": return say("No date yet.", { act: "call", label: `Call ${them}` });
    case "remind_them":
      return say("Due tomorrow, and they said a reminder is fine.", { act: "remind", label: `Remind ${them}` });
    case "ask_you_if_done":
      return say("The day has come. Did it get done?",
        { act: "done", label: "Yes, it’s done" }, { act: "not_done", label: "No, not yet" });
    case "ask_you_for_input": return say(waitingForYou(s, task), { act: "answer", label: "Send my answer" });
    case "hand_back": return say(handBack(s, task));
    case "nothing": return say(task.status === "done"
      ? task.answer && task.owner === "you" ? `Done. You said: “${task.answer}”` : "Done."
      : "Stopped. We won’t call about this.");
  }
}

/** "The carpenter and the electrician are both waiting for you." */
export function waitingForYou(s: AppState, you: Task): string {
  const names = [...new Set(s.tasks
    .filter((t) => t.id !== you.id && t.status === "open" && s.root[t.id]?.id === you.id)
    .map((t) => who(t.contactName)))];
  if (names.length === 0) return "This is waiting for you.";
  if (names.length === 1) return `${capital(names[0])} is waiting for you.`;
  if (names.length === 2) return `${capital(names[0])} and ${names[1]} are both waiting for you.`;
  return `${capital(names.slice(0, -1).join(", "))} and ${names.at(-1)} are all waiting for you.`;
}

export interface Chain {
  tasks: Task[];
  /** Set when the last task waits for one that is already on screen: a loop, or a shared blocker. */
  backTo: Task | null;
}

/** Groups tasks into chains, from what you want down to what is holding it up. */
export function chains(s: AppState): Chain[] {
  const shown = new Set<string>();
  const follow = (start: Task): Chain => {
    const tasks: Task[] = [];
    let task: Task | undefined = start;
    while (task && !shown.has(task.id)) {
      shown.add(task.id);
      tasks.push(task);
      task = find(s, task.blockedBy);
    }
    return { tasks, backTo: task ?? null };
  };
  const blocks = new Set(s.tasks.map((t) => t.blockedBy));
  const tops = s.tasks.filter((t) => !blocks.has(t.id)).map(follow);
  // In a loop everybody blocks somebody, so nobody is at the top. Start anywhere.
  const loops = s.tasks.flatMap((t) => (shown.has(t.id) ? [] : [follow(t)]));
  return [...tops, ...loops];
}
