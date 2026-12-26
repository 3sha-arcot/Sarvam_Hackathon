// Is it better to chase the real blocker than to remind everyone who is late? Costs nothing: no model runs here.
// Run: node evals/blockers.ts
// First it checks our count of waiting tasks against a slow, simple count. Then it plays 200 made-up boards
// twice, day by day. This is a simulation with our own rules for how people act. It isn't time saved in real life.
import type { Task } from "../src/contracts/types.ts";
import { addDays } from "../src/core/dates.ts";
import { impacts } from "../src/core/impact.ts";
import { MAX_CALLS, planToday } from "../src/core/planner.ts";

const START = "2026-12-28", DAYS = 30, BOARDS = 200;
/** Random numbers that are the same in every run. */
function dice(seed: number) {
  return (n: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
}
const task = (i: number, edit: Partial<Task> = {}): Task => ({
  id: `t${String(i).padStart(2, "0")}`, title: `Task ${i}`, owner: "contact", contactId: `c${i}`, contactName: `Person ${i}`,
  status: "open", due: null, calls: 0, lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null, ...edit,
});

// 1. Counting. The slow way walks from every task to whatever it reaches.
const reaches = (tasks: Task[], from: Task, id: string) => {
  let at = from.blockedBy;
  for (let i = 0; at && i <= tasks.length; i++, at = tasks.find((t) => t.id === at)!.blockedBy) if (at === id) return true;
  return false;
};
let rightRoot = 0, rightCount = 0, loops = 0;
for (let n = 0; n < 40; n++) {
  const roll = dice(n + 1), size = 3 + roll(10), loop = n >= 30;
  const tasks = Array.from({ length: size }, (_, i) => task(i, i > 0 && roll(4) > 0 ? { blockedBy: task(roll(i)).id } : {}));
  if (loop) { tasks[0].blockedBy = tasks[1].id; tasks[1].blockedBy = tasks[0].id; }
  const waiting = (id: string) => tasks.filter((t) => t.id !== id && reaches(tasks, t, id)).length;
  const [first] = impacts(tasks, START);
  if (loop) {
    const inLoop = tasks.filter((t) => t.id === "t00" || reaches(tasks, t, "t00")).length - 2;
    const found = impacts(tasks, START).find((i) => i.kind === "loop");
    if (found?.rootId === "t00" && found.downstream.length === inLoop) loops++;
    continue;
  }
  const roots = tasks.filter((t) => !t.blockedBy);
  const most = Math.max(...roots.map((t) => waiting(t.id)));
  if (most === 0 ? !first : waiting(first.rootId) === most && !tasks.find((t) => t.id === first.rootId)!.blockedBy) rightRoot++;
  if (impacts(tasks, START).every((i) => i.downstream.length === waiting(i.rootId))) rightCount++;
}
console.log(`Graphs: the right blocker first in ${rightRoot} of 30, every count exact in ${rightCount} of 30, loops ${loops} of 10\n`);

// 2. Playing. Everyone acts the same in both: someone who is stuck says who they wait for and can do nothing.
// Someone who is free gives a day two days ahead and keeps it. You answer the day after you're asked.
interface Score { calls: number; wasted: number; done: number; finished: number; days: number }
function play(board: Task[], waitsFor: Map<string, string>, blockerFirst: boolean): Score {
  const tasks = new Map(board.map((t) => [t.id, { ...t }]));
  const free = (id: string) => !waitsFor.has(id) || tasks.get(waitsFor.get(id)!)!.status === "done";
  const asked = new Set<string>();
  const score: Score = { calls: 0, wasted: 0, done: 0, finished: 0, days: DAYS };
  for (let d = 0, today = START; d < DAYS; d++, today = addDays(today, 1)) {
    // Everyone's plan is made in the morning, before anything happens that day.
    const calls: Task[] = [];
    for (const t of tasks.values()) {
      if (t.status !== "open") continue;
      if (t.owner === "you") { // you answer a day after you were asked, whichever way we plan
        if (asked.has(t.id)) t.status = "done"; else asked.add(t.id);
      } else if (t.due !== null) {
        if (t.due <= today) t.status = "done"; // they gave a real day and kept it, and you said so
      } else if (blockerFirst ? planToday(tasks, t.id, today) === "call_them" : t.calls < MAX_CALLS) calls.push(t);
    }
    for (const t of calls) {
      score.calls++; t.calls++; t.lastCall = today;
      if (free(t.id)) t.due = addDays(today, 2);
      else { score.wasted++; t.blockedBy = waitsFor.get(t.id)!; } // you approve the link the same day
    }
    if ([...tasks.values()].every((t) => t.status === "done")) { score.days = d + 1; break; }
  }
  score.done = [...tasks.values()].filter((t) => t.status === "done").length;
  score.finished = Number(score.done === tasks.size);
  return score;
}
const sum: Record<"everyone" | "blocker", Score> = {
  everyone: { calls: 0, wasted: 0, done: 0, finished: 0, days: 0 }, blocker: { calls: 0, wasted: 0, done: 0, finished: 0, days: 0 },
};
let all = 0;
for (let n = 0; n < BOARDS; n++) {
  const roll = dice(1000 + n), size = 4 + roll(5);
  const waitsFor = new Map<string, string>();
  const board = Array.from({ length: size }, (_, i) => {
    if (i > 0 && roll(3) > 0) waitsFor.set(task(i).id, task(roll(i)).id);
    return task(i, i === 0 && roll(2) ? { owner: "you", contactId: null, contactName: null } : {});
  });
  all += size;
  for (const [name, first] of [["everyone", false], ["blocker", true]] as const) {
    const s = play(board, waitsFor, first);
    for (const k of Object.keys(s) as (keyof Score)[]) sum[name][k] += s[k];
  }
}
const row = (name: string, s: Score) => console.log(
  `| ${name} | ${s.calls} | ${s.wasted} | ${s.done} of ${all} | ${s.finished} of ${BOARDS} |`);
console.log(`| ${BOARDS} made-up boards, ${DAYS} days | Calls | Calls to someone who was stuck | Tasks done | Boards finished |\n|---|---|---|---|---|`);
row("Call everyone who is late", sum.everyone);
row("Find the blocker first", sum.blocker);
const less = (a: number, b: number) => (a ? `${(100 * (1 - b / a)).toFixed(1)}%` : "nothing to compare");
console.log(`\nFewer calls: ${less(sum.everyone.calls, sum.blocker.calls)}. Fewer calls to someone stuck: ${less(sum.everyone.wasted, sum.blocker.wasted)}.`);
