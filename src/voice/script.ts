// Turns our data into the words the agent's script needs. No AI here.
import type { AgentVariable } from "../../agent/prompt.ts";

const DAYS = ["ravivaar", "somvaar", "mangalvaar", "budhvaar", "guruvaar", "shukravaar", "shanivaar"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

/** The weekday of `today` plus some days, in Hinglish. */
export function weekday(today: string, after: number): string {
  const d = new Date(today + "T00:00:00Z");
  return DAYS[(d.getUTCDay() + after) % 7];
}

/**
 * Aaj, kal and parso, so the model never works out a weekday itself.
 * A longer list made it worse: it kept picking the wrong weekday for "do tareekh".
 */
export function calendar(today: string): string {
  return ["aaj", "kal", "parso"].map((word, i) => {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + i);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} = ${DAYS[d.getUTCDay()]} (${word})`;
  }).join(", ");
}

/**
 * What the agent says once the contact agrees to talk. Code writes it, because the
 * model invented news about the work when it had to choose an opening by itself.
 * Don't start with "Main": the voice can read it as the English word.
 */
export function firstLine(v: Record<string, string>): string {
  const task = v.task?.trim() || "kaam";
  const promise = v.promise_history?.trim();
  const answer = v.customer_answer?.trim();
  const told = answer ? `Aapke sawaal ka jawab: "${answer}". ` : "";
  if (promise && v.call_type === "reminder") {
    return `${told}${task} ke liye aapne kaha tha: "${promise}". Aapko kuch chahiye toh nahi?`;
  }
  if (promise && v.call_type === "follow_up") {
    return `${told}${task} ke liye aapne kaha tha: "${promise}". Ab kaam kaisa chal raha hai?`;
  }
  return answer ? `${told}Ab ${task} kab tak ho jayega?`
    : `${task} ke baare mein poochhna tha. Kab tak ho jayega?`;
}

/** Turns the contract's variables into the ones the script reads. `today` is YYYY-MM-DD. */
export function forAgent(v: Record<string, string>): Record<AgentVariable, string> {
  return {
    customer_name: v.customer_name?.trim() || "customer",
    task: v.task?.trim() || "kaam",
    calendar: calendar(v.today),
    first_line: firstLine(v),
    offer_reminder: !v.call_type || v.call_type === "first" ? "yes" : "no",
  };
}
