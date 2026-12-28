import type { Lang } from "../contracts/extras";
import type { Task } from "../contracts/types";
import { pathTo } from "./recovery";

export interface Seat { name: string; job: string; lang: Lang; joined: boolean; sample: boolean }
export interface Line { seat: number; text: string; lang: Lang; due: string | null }
export interface Meeting {
  seats: Seat[]; lines: Line[]; today: string; turn: number;
  phase: "ask" | "answer" | "date" | "review" | "confirmed" | "stopped";
}
export interface RoomData extends Meeting {
  askedBy?: number; expires: number; tasks: Task[]; invites: string[]; demo: boolean;
}
export interface RoomView extends Meeting {
  me: number; version: number; links: string[]; expires: number; demo: boolean; fake: boolean;
}

export function chain(tasks: Task[], goal: string) {
  const { steps, problem } = pathTo(tasks, goal);
  if (problem || !steps.length || steps.at(-1)?.owner !== "contact") return null;
  const people = steps.filter(t => t.owner === "contact");
  if (people.some(t => !t.contactId) || new Set(people.map(t => t.contactId)).size !== people.length ||
      steps.slice(1).some(t => t.owner === "you")) return null;
  return { people: people.reverse(), decision: steps.find(t => t.owner === "you") };
}

export const earliest = (r: Meeting) => r.lines.findLast(l => l.due)?.due ?? r.today;

/** Walk from the deliverable to its prerequisite, then collect dates in reverse. */
export function advance(r: Meeting, text: string, due: string | null, needsOwner: boolean) {
  if (r.phase === "date" && (!due || due < earliest(r))) return false;
  if (!["ask", "answer", "date"].includes(r.phase)) return false;
  r.lines.push({ seat: r.turn, lang: r.seats[r.turn].lang, text, due: r.phase === "date" ? due : null });
  if (r.phase === "ask") {
    if (r.turn + 1 < r.seats.length) r.turn++;
    else if (needsOwner) { r.turn = 0; r.phase = "answer"; }
    else r.phase = "date";
  } else if (r.phase === "answer") {
    r.turn = r.seats.length - 1;
    r.phase = "date";
  } else if (--r.turn === 0) r.phase = "review";
  return true;
}

export function prompt(r: Meeting) {
  if (r.phase === "ask") return `What is holding up ${r.seats[r.turn].job}?`;
  if (r.phase === "answer") return r.seats[0].job;
  if (r.phase === "date") return `When can you finish ${r.seats[r.turn].job}? Earliest day: ${earliest(r)}.`;
  return "Pakka Patra";
}
