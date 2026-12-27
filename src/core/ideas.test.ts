import { expect, test } from "vitest";
import type { PromiseMade, Task } from "../contracts/types";
import { yearEnd } from "./new-year";
import { progressOf } from "./recovery";
import { median, usualSlip } from "./slip";
import { usualWait } from "./waited";

const task = (id: string, edit: Partial<Task> = {}): Task => ({
  id, title: id, owner: "contact", contactId: "c", contactName: "Carpenter", status: "open", due: null, calls: 0, lastCall: null,
  nudgeOk: false, blockedBy: null, question: null, answer: null, ...edit,
});
const said = (taskId: string, ...days: (string | null)[]): PromiseMade[] =>
  days.map((due, i) => ({ id: `${taskId}${i}`, taskId, words: "kal", saidOn: "2026-12-01", due, kept: null }));
const done = (id: string) => task(id, { status: "done" });

test("the middle of some numbers", () => expect([[], [4], [1, 9, 2], [1, 2, 5, 9], [0, 1]].map(median)).toEqual([null, 4, 2, 3, 0]));

test("the usual delay needs three finished tasks that had a day", () => {
  const promises = [...said("a", "2026-12-10", "2026-12-13"), ...said("b", "2026-12-10"), ...said("c", "2026-12-10", null, "2026-12-15"), ...said("d", null)];
  expect(usualSlip({ tasks: [done("a"), done("b"), done("d")], promises })).toBeNull();
  expect(usualSlip({ tasks: [done("a"), done("b"), done("c"), task("e")], promises })).toEqual({ days: 3, tasks: 3 });
});
test("work that moved earlier counts as earlier, and your own part isn't counted", () => {
  const promises = ["a", "b", "c"].flatMap((id) => said(id, "2026-12-10", "2026-12-08"));
  expect(usualSlip({ tasks: ["a", "b", "c"].map(done), promises })).toEqual({ days: -2, tasks: 3 });
  expect(usualSlip({ tasks: ["a", "b", "c"].map((id) => ({ ...done(id), owner: "you" as const })), promises })).toBeNull();
});

test("how long people wait for you needs two answers", () => {
  const at = (taskId: string, type: string, storyDay: string) => ({ taskId, type, storyDay });
  const one = [at("a", "task_added", "2026-12-20"), at("a", "answer_approved", "2026-12-24")];
  expect(usualWait([])).toBeNull();
  expect(usualWait(one)).toBeNull();
  expect(usualWait([...one, at("b", "task_added", "2026-12-24"), at("b", "answer_approved", "2026-12-24")])).toEqual({ days: 2, answers: 2 });
  expect(usualWait([...one, at("b", "answer_approved", "2026-12-24")])).toBeNull(); // we don't know since when
});

test.each([["2026-12-28", null], ["2026-12-29", 2027], ["2026-12-31", 2027], ["2027-01-01", 2027], ["2027-01-03", 2027], ["2027-01-04", null], ["2026-06-15", null]])(
  "on %s the New Year card is for %s", (today, year) => {
    const tasks = [task("small", { owner: "you" }), task("big", { owner: "you" }), task("w", { blockedBy: "big" })];
    expect(yearEnd({ tasks, today })?.year ?? null).toBe(year);
  });
test("the answer that frees the most work comes first, and one answer needs no card", () => {
  const tasks = [task("small", { owner: "you" }), task("big", { owner: "you" }), task("w", { blockedBy: "big" }), task("over", { owner: "you", status: "done" })];
  expect(yearEnd({ tasks, today: "2026-12-30" })!.owed.map((t) => t.id)).toEqual(["big", "small"]);
  expect(yearEnd({ tasks: tasks.slice(1), today: "2026-12-30" })).toBeNull();
});

test("progress counts real steps, and stops at a loop", () => {
  const chain = [task("a", { blockedBy: "b" }), { ...done("b"), blockedBy: "c" }, done("c")];
  expect(progressOf(chain, "a")).toEqual({ done: 2, all: 3 });
  expect(progressOf([done("a")], "a")).toEqual({ done: 1, all: 1 });
  expect(progressOf([task("a", { blockedBy: "b" }), task("b", { blockedBy: "a" })], "a")).toEqual({ done: 0, all: 2 });
  expect(progressOf(chain, "gone")).toEqual({ done: 0, all: 0 });
});
