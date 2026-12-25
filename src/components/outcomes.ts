// What a finished call changed, in words, and how to correct it. Lane A already decided the outcome.
import type { AppState, CallResult, Task, Understanding } from "@/contracts/types";
import { addDays, resolveDate } from "@/core/dates";
import { capital, longDate, waitsFor, who } from "./words";

/** Other people you're already chasing. "Badhai" may be the carpenter you know. */
export const peopleYouKnow = (state: AppState, task: Task) => state.tasks.filter((t) =>
  t.status === "open" && t.id !== task.id && t.contactName !== null && t.contactId !== task.contactId);

/** They blamed someone who is already waiting for them, so they're waiting for each other. */
export const blamesBack = (state: AppState, task: Task, name: string | null) => peopleYouKnow(state, task).find((t) =>
  t.contactName!.toLowerCase() === name?.trim().toLowerCase() && waitsFor(state, t, task.id));

/** The heading and the line below it, for each way a call can end. */
export function whatChanged({ outcome, proposal, state, understanding: u }: CallResult, task: Task): { title: string; line: string } {
  const them = who(task.contactName);
  const due = state.tasks.find((t) => t.id === task.id)?.due ?? null;
  switch (outcome) {
    case "save_new_date":
      return { title: "Now it’s a date", line: `We’ll check on ${due ? longDate(due) : "that day"}.` };
    case "ask_who_is_blocking":
      if (!proposal) return { title: "Waiting for a delivery", line: `We’ll check on ${due ? longDate(due) : "the day it comes"}.` };
      if (proposal.owner === "you") {
        return { title: "They say it’s waiting for you", line: `${capital(them)} can’t go on until you answer this.` };
      }
      if (blamesBack(state, task, proposal.contactName)) {
        return { title: "They’re waiting for each other", line: `${capital(them)} says ${who(proposal.contactName)} has to go first.` };
      }
      return {
        title: proposal.contactName ? `Shall we ask ${who(proposal.contactName)}?` : "Someone else is holding this up",
        line: `${capital(them)} can’t go on until this is done: ${proposal.title}.`,
      };
    case "confirm_with_you": return { title: "They say it’s done", line: "Is it? You decide." };
    case "tell_you":
      return { title: "They won’t do it", line: `We’ve stopped calling ${them} about this. You’ll need someone else.` };
    case "try_again_later":
      return u.reply === "blocked" && u.stuckWith === "supplier"
        ? { title: "Waiting for a delivery", line: "They didn’t say when it will come, so we’ll ask again another day." }
        : { title: "Still no date", line: "They didn’t give a clear day, so we haven’t written one down." };
    case "never_call_again":
      return { title: "We won’t call again", line: `${capital(them)} asked us to stop, so we’ve closed everything we were chasing them for.` };
    case "check_with_you": return { title: "Is this right?", line: `We’re not sure what ${them} meant. What did you hear?` };
  }
}

/** The choices on "Is this right?". Being stuck is three choices, because what happens next is different. */
export const MEANINGS = {
  firm: "It will be ready on a day",
  vague: "It will happen, but no clear day",
  worker: "Another worker has to finish first",
  you: "They’re waiting for me",
  supplier: "They’re waiting for a delivery",
  done: "It’s already done",
  refused: "They won’t do it",
  opt_out: "They don’t want these calls",
} as const;
export type Meaning = keyof typeof MEANINGS;

export interface Correction {
  meaning: Meaning;
  due: string;     // only for firm
  title: string;   // what has to happen first
  name: string;    // who has to do it
  question: string; // what they need from you
}

/** What we show first: our best guess, for you to change. */
export function firstGuess(u: Understanding, today: string): Correction {
  const due = resolveDate(u.day, today);
  const stuck = { another_worker: "worker", customer: "you", supplier: "supplier", contact: "vague", unclear: "vague" } as const;
  return {
    meaning: u.reply === "blocked" ? stuck[u.stuckWith] : u.reply,
    due: due && due >= today ? due : "",
    title: u.blockerTitle ?? "", name: u.blockerContact ?? "", question: u.question ?? "",
  };
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** Your correction, in the shape /confirm wants. The day goes back as "in so many days", never as a date. */
export function corrected(u: Understanding, c: Correction, today: string): Understanding {
  const { meaning } = c;
  const stuck = meaning === "worker" ? "another_worker" : meaning === "you" ? "customer" : meaning === "supplier" ? "supplier" : null;
  return {
    ...u,
    reply: meaning === "worker" || meaning === "you" || meaning === "supplier" ? "blocked" : meaning,
    stuckWith: stuck ?? "contact",
    day: { word: null, inDays: meaning === "firm" && c.due ? daysBetween(today, c.due) : null, dayOfMonth: null,
      tense: meaning === "firm" ? "future" : "unclear" },
    blockerTitle: stuck ? c.title.trim() || null : null,
    blockerContact: meaning === "worker" ? c.name.trim() || null : null,
    question: meaning === "you" ? c.question.trim() || null : null,
  };
}

/** The last date someone can pick. resolveDate accepts at most 60 days. */
export const lastDay = (today: string) => addDays(today, 60);

export const taskIn = (state: AppState, id: string) => state.tasks.find((t) => t.id === id);
