// Around New Year, the answers you still owe, with the one that frees the most work first.
import type { AppState, Task } from "../contracts/types.ts";
import { impacts } from "./impact.ts";

/** From 29 December to 3 January, on the board's own calendar. One answer is on the red page already, so this needs two. */
export function yearEnd({ tasks, today }: Pick<AppState, "tasks" | "today">): { year: number; owed: Task[] } | null {
  const day = today.slice(5);
  if (day < "12-29" && day > "01-03") return null;
  const order = impacts(tasks, today).map((i) => i.rootId);
  const place = (t: Task) => (order.includes(t.id) ? order.indexOf(t.id) : order.length);
  const owed = tasks.filter((t) => t.owner === "you" && t.status === "open" && !t.answer).toSorted((a, b) => place(a) - place(b));
  return owed.length < 2 ? null : { year: Number(today.slice(0, 4)) + (day > "06" ? 1 : 0), owed };
}
