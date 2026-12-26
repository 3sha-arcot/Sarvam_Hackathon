// Finds the one thing that would free the most work. It never says who may be called: planToday does.
import type { Impact } from "../contracts/extras.ts";
import type { Task } from "../contracts/types.ts";
import { rootBlocker } from "./planner.ts";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Every open task that is holding up others, most important first. The order never depends on chance. */
export function impacts(tasks: Task[], today: string): Impact[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const groups = new Map<string, { kind: Impact["kind"]; tasks: Task[] }>();
  for (const t of tasks) {
    if (t.status !== "open") continue;
    const found = rootBlocker(byId, t.id);
    // Everyone in a loop meets it at a different point, so name the loop after its lowest ID.
    const id = found.kind === "loop" ? loopFrom(byId, found.id).toSorted()[0] : found.id;
    const group = groups.get(id) ?? { kind: found.kind, tasks: [] };
    group.tasks.push(t);
    groups.set(id, group);
  }
  const list: Impact[] = [];
  for (const [rootId, group] of groups) {
    const root = byId.get(rootId)!;
    const inside = new Set(group.kind === "loop" ? loopFrom(byId, rootId) : [rootId]);
    const waiting = group.tasks.filter((t) => !inside.has(t.id));
    if (waiting.length === 0 && group.kind !== "loop" && root.owner !== "you") continue; // it holds up nobody
    const late = group.tasks.filter((t) => t.due !== null && t.due < today).length;
    const direct = waiting.filter((t) => t.blockedBy !== null && inside.has(t.blockedBy));
    const yours = root.owner === "you" && root.status === "open";
    list.push({
      rootId, kind: group.kind, yours, overdue: late,
      direct: direct.map((t) => t.id).toSorted(), downstream: waiting.map((t) => t.id).toSorted(),
      why: [
        ...(yours ? ["Only you can do this one"] : []),
        ...(group.kind === "loop" ? ["They are waiting for each other"] : []),
        ...(group.kind === "stuck" ? ["We can't call about this one"] : []),
        ...(waiting.length ? [`${plural(waiting.length, "task")} waiting`] : []),
        ...(late ? [`${late} past the promised day`] : []),
      ],
    });
  }
  const due = (i: Impact) => byId.get(i.rootId)!.due ?? "9999";
  return list.toSorted((a, b) =>
    b.downstream.length - a.downstream.length || Number(b.yours) - Number(a.yours) || b.overdue - a.overdue ||
    due(a).localeCompare(due(b)) || a.rootId.localeCompare(b.rootId));
}

function loopFrom(byId: Map<string, Task>, start: string): string[] {
  const ids: string[] = [];
  for (let id: string | null | undefined = start; id && !ids.includes(id); id = byId.get(id)?.blockedBy) ids.push(id);
  return ids;
}
