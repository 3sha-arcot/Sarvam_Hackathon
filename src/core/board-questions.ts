import type { AppState, Task } from "../contracts/types.ts";
import { impacts } from "./impact.ts";

export const boardTopics = ["boardBlocker", "boardLate", "boardToday", "boardMine", "boardUndated"] as const;
export type BoardTopic = typeof boardTopics[number];
export const isBoardTopic = (topic: string): topic is BoardTopic => boardTopics.some(t => t === topic);

function list(tasks: Task[]) {
  const more = tasks.length - 3;
  return tasks.slice(0, 3).map(t => `“${t.title}”`).join(", ") + (more > 0 ? ` and ${more} more` : "");
}

function biggest(state: AppState) {
  const byId = new Map(state.tasks.map(t => [t.id, t]));
  const people = new Map<string, { person: string; roots: Task[]; waiting: Task[] }>();
  const unresolved: Task[] = [];
  for (const impact of impacts(state.tasks, state.today)) {
    const root = byId.get(impact.rootId)!;
    if (impact.kind !== "root") {
      unresolved.push(impact.kind === "loop" ? root : byId.get(impact.direct[0])!);
      continue;
    }
    if (!impact.downstream.length) continue;
    // Each open task has one root. Different contacts can share a display name.
    const key = impact.yours ? "you" : root.contactId ? "contact:" + root.contactId : "task:" + root.id;
    const group = people.get(key) ?? {
      person: impact.yours ? "You" : root.contactName || "Unassigned", roots: [], waiting: [],
    };
    group.roots.push(root);
    group.waiting.push(...impact.downstream.map(id => byId.get(id)!));
    people.set(key, group);
  }
  const ranked = [...people.values()].sort((a, b) => b.waiting.length - a.waiting.length);
  const note = unresolved.length ? " Review circular or stopped dependencies separately." : "";
  if (!ranked.length) return { text: "No single blocker found across the board." + note, tasks: unresolved };
  const count = ranked[0].waiting.length;
  const top = ranked.filter(g => g.waiting.length === count);
  const heading = top.length > 1 ? `${top.length} tied for biggest blocker, ${count} waiting on each.` :
    `Biggest blocker: ${top[0].person}. ${count} open ${count === 1 ? "task depends" : "tasks depend"} on this work.`;
  const details = top.slice(0, 2).map(g =>
    `${g.person} · ${list(g.roots)}. Waiting: ${list(g.waiting)}.`).join(" ");
  return { text: heading + " " + details + note, tasks: [...top.flatMap(g => [...g.roots, ...g.waiting]), ...unresolved] };
}

export function boardAnswer(state: AppState, topic: BoardTopic) {
  if (topic === "boardBlocker") return biggest(state);
  const open = state.tasks.filter(t => t.status === "open");
  const tasks = open.filter(t => {
    if (topic === "boardLate") return t.due && t.due < state.today;
    if (topic === "boardToday") return t.due === state.today;
    if (topic === "boardMine") return t.owner === "you" && !t.answer;
    return t.owner === "contact" && !t.due;
  }).sort((a, b) => (a.due ?? "9999").localeCompare(b.due ?? "9999") || a.id.localeCompare(b.id));
  const label = { boardLate: "Overdue", boardToday: "Due today", boardMine: "Waiting for your input", boardUndated: "Without a confirmed date" }[topic];
  return { text: `${label}: ${tasks.length}.` + (tasks.length ? " " + list(tasks) + "." : ""), tasks };
}
