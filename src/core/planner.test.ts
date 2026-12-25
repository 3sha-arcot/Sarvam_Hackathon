import { expect, test } from "vitest";
import type { Reply, Task } from "../contracts/types.ts";
import { gameResult, handleReply, MAX_CALLS, planToday, rootBlocker } from "./planner.ts";

const TODAY = "2026-12-30";
const task = (id: string, edit: Partial<Task> = {}): Task => ({
  id, title: id, owner: "contact", contactId: id, contactName: id, status: "open", due: null, calls: 0,
  lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null, ...edit,
});
const all = (...tasks: Task[]) => new Map(tasks.map((t) => [t.id, t]));
const plan = (edit: Partial<Task>) => planToday(all(task("a", edit)), "a", TODAY);

test("follows a chain to its end", () => {
  const tasks = all(task("cabinets", { blockedBy: "wiring" }), task("wiring", { blockedBy: "you" }),
    task("you", { owner: "you" }));
  for (const id of tasks.keys()) expect(rootBlocker(tasks, id)).toEqual({ kind: "root", id: "you" });
  expect([...tasks.keys()].map((id) => planToday(tasks, id, TODAY)))
    .toEqual(["wait_for_blocker", "wait_for_blocker", "ask_you_for_input"]);
});

test("a finished blocker no longer blocks", () => {
  const tasks = all(task("cabinets", { blockedBy: "wiring" }), task("wiring", { status: "done" }));
  expect(rootBlocker(tasks, "cabinets")).toEqual({ kind: "root", id: "cabinets" });
  expect(planToday(tasks, "cabinets", TODAY)).toBe("call_them");
});

test("two people blaming each other is a loop, and nobody gets called", () => {
  const tasks = all(task("cabinets", { blockedBy: "wiring" }), task("wiring", { blockedBy: "cabinets" }));
  expect(rootBlocker(tasks, "cabinets").kind).toBe("loop");
  expect([planToday(tasks, "cabinets", TODAY), planToday(tasks, "wiring", TODAY)])
    .toEqual(["hand_back", "hand_back"]);
});

test("a loop further down the chain is found too", () => {
  const tasks = all(task("a", { blockedBy: "b" }), task("b", { blockedBy: "c" }), task("c", { blockedBy: "b" }));
  expect(rootBlocker(tasks, "a").kind).toBe("loop");
});

test("waiting for a stopped task hands everything back to you", () => {
  const tasks = all(task("cabinets", { blockedBy: "wiring" }), task("wiring", { status: "stopped" }));
  expect(rootBlocker(tasks, "cabinets")).toEqual({ kind: "stuck", id: "wiring" });
  expect(planToday(tasks, "cabinets", TODAY)).toBe("hand_back");
  expect(planToday(tasks, "wiring", TODAY)).toBe("nothing");
});

test.each([
  ["no live promise", {}, "call_them"],
  ["already called today", { calls: 1, lastCall: TODAY }, "wait"],
  ["called yesterday", { calls: 1, lastCall: "2026-12-29" }, "call_them"],
  ["three calls made", { calls: MAX_CALLS, lastCall: "2026-12-29" }, "hand_back"],
  ["due today", { due: TODAY }, "ask_you_if_done"],
  ["overdue", { due: "2026-12-28" }, "ask_you_if_done"],
  ["due tomorrow, reminder agreed", { due: "2026-12-31", nudgeOk: true }, "remind_them"],
  ["due tomorrow, no reminder agreed", { due: "2026-12-31" }, "wait"],
  ["due tomorrow, but out of calls", { due: "2026-12-31", nudgeOk: true, calls: MAX_CALLS }, "wait"],
  ["due in two days", { due: "2027-01-01", nudgeOk: true }, "wait"],
  ["done", { status: "done" }, "nothing"],
  ["yours, with no date", { owner: "you" }, "ask_you_for_input"],
  ["yours, due later", { owner: "you", due: "2027-01-02" }, "wait"],
] as [string, Partial<Task>, string][])("%s", (_, edit, action) => {
  expect(plan(edit)).toBe(action);
});

test.each([
  ["firm", 0.9, TODAY, "save_new_date"], ["firm", 0.9, null, "try_again_later"],
  ["vague", 0.9, null, "try_again_later"], ["vague", 0.9, TODAY, "try_again_later"],
  ["blocked", 0.9, null, "ask_who_is_blocking"], ["done", 0.9, null, "confirm_with_you"],
  ["refused", 0.9, null, "tell_you"], ["firm", 0.74, TODAY, "check_with_you"],
  ["firm", 0.75, TODAY, "save_new_date"], ["opt_out", 0.1, null, "never_call_again"],
] as [Reply, number, string | null, string][])("%s at %d with date %s", (reply, p, date, outcome) => {
  expect(handleReply(reply, p, date)).toBe(outcome);
});

test("only a firm date pins the player down, and uncertainty waits for confirmation", () => {
  expect(gameResult(handleReply("firm", 1, TODAY))).toBe("pinned_down");
  expect(gameResult(handleReply("firm", 1, null))).toBe("escaped");
  expect(gameResult(handleReply("blocked", 1, TODAY))).toBe("escaped");
  expect(gameResult(handleReply("firm", 0.5, TODAY))).toBeNull();
});
