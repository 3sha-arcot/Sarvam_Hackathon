// Turns our data into the words the agent's script needs. No AI here.
import { VARIABLES, type AgentVariable } from "../../agent/prompt.ts";

const DAYS = ["ravivaar", "somvaar", "mangalvaar", "budhvaar", "guruvaar", "shukravaar", "shanivaar"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

/** "somvaar, 28 December (kal mangalvaar, parso budhvaar)", so the model never works out weekdays. */
export function describeToday(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  const day = d.getUTCDay();
  return `${DAYS[day]}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` +
    ` (kal ${DAYS[(day + 1) % 7]}, parso ${DAYS[(day + 2) % 7]})`;
}

/** The contract uses "" for nothing. The script needs a word it can see, so send "none". */
export function withNone(variables: Record<string, string>): Record<AgentVariable, string> {
  const names = Object.keys(VARIABLES) as AgentVariable[];
  return Object.fromEntries(names.map((n) => [n, variables[n]?.trim() || "none"])) as Record<AgentVariable, string>;
}
