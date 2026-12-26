import { describe, expect, test } from "vitest";
import type { PromiseMade, Task } from "../contracts/types.ts";
import { briefFacts, briefText } from "./brief.ts";
import { toAppState } from "./changes.ts";
import { impacts } from "./impact.ts";
import { riskOf } from "./risk.ts";

const TODAY = "2026-12-30";
const task = (id: string, blockedBy: string | null = null, edit: Partial<Task> = {}): Task => ({
  id, title: id.toUpperCase(), owner: "contact", contactId: id, contactName: id, status: "open", due: null, calls: 0,
  lastCall: null, nudgeOk: false, blockedBy, question: null, answer: null, ...edit,
});
const you = (id: string, edit: Partial<Task> = {}) => task(id, null, { owner: "you", contactId: null, contactName: null, ...edit });
const level = (tasks: Task[], id: string, promises: PromiseMade[] = []) => riskOf(tasks, promises, id, TODAY);

describe("impacts", () => {
  test("a chain that ends with you", () => {
    expect(impacts([task("a", "b"), task("b", "c"), you("c")], TODAY)).toEqual([expect.objectContaining({
      rootId: "c", kind: "root", yours: true, direct: ["b"], downstream: ["a", "b"],
    })]);
  });
  test("two chains that share a blocker are counted once each", () => {
    const [first] = impacts([task("a", "c"), task("b", "c"), task("d", "a"), you("c")], TODAY);
    expect(first).toMatchObject({ direct: ["a", "b"], downstream: ["a", "b", "d"] });
  });
  test("finished work holds nobody up", () => {
    expect(impacts([task("a", "b"), task("b", "c", { status: "done" }), you("c", { status: "done" })], TODAY)).toEqual([]);
  });
  test("a loop is one group however you enter it", () => {
    const [loop, ...rest] = impacts([task("a", "b"), task("b", "c"), task("c", "b")], TODAY);
    expect(loop).toMatchObject({ kind: "loop", rootId: "b", downstream: ["a"], yours: false });
    expect(rest).toEqual([]);
  });
  test("someone we can't call is a dead end", () => {
    expect(impacts([task("a", "b"), task("b", null, { status: "stopped" })], TODAY)[0]).toMatchObject({ kind: "stuck", rootId: "b" });
  });
  test("a missing link counts as no link", () => expect(impacts([task("a", "gone")], TODAY)).toEqual([]));
  test("the most work freed comes first, then yours, then the ID", () => {
    const list = impacts([task("a", "x"), task("b", "y"), task("c", "y"), you("x"), task("y"), task("d", "w"), task("w")], TODAY);
    expect(list.map((i) => i.rootId)).toEqual(["y", "x", "w"]);
  });
  test("a chain of 500 is quick and exact", () => {
    const long = Array.from({ length: 500 }, (_, i) => task(`t${i}`, i < 499 ? `t${i + 1}` : null));
    expect(impacts(long, TODAY)[0].downstream).toHaveLength(499);
  });
});

describe("risk", () => {
  const promise = (due: string | null, kept: boolean | null): PromiseMade => ({ id: "p", taskId: "a", words: "", saidOn: TODAY, due, kept });
  test("past the day", () => expect(level([task("a", null, { due: "2026-12-29" })], "a").level).toBe("overdue"));
  test("due tomorrow but still waiting", () =>
    expect(level([task("a", "b", { due: "2026-12-31" }), task("b")], "a")).toMatchObject({ level: "high", reasons: [{ code: "due_soon_blocked" }] }));
  test("due later is fine", () => expect(level([task("a", null, { due: "2027-01-05" })], "a").level).toBe("none"));
  test("due today and free to go is a note, not a risk", () =>
    expect(level([task("a", null, { due: TODAY })], "a")).toEqual({ level: "none", reasons: [{ code: "due_soon", line: "It's due today." }] }));
  test("no date", () => expect(level([task("a")], "a").reasons[0].code).toBe("no_date"));
  test("a date that moved and a missed promise", () =>
    expect(level([task("a", null, { due: "2027-01-05" })], "a", [promise("2026-12-29", false), promise("2027-01-05", null)]).reasons.map((r) => r.code))
      .toEqual(["date_moved", "missed_before"]));
  test("a loop", () => expect(level([task("a", "b"), task("b", "a")], "a").level).toBe("high"));
  test("no more calls", () => expect(level([task("a", null, { calls: 3 })], "a").level).toBe("high"));
  test("closed work has no risk", () => expect(level([task("a", null, { status: "stopped", due: "2026-01-01" })], "a").level).toBe("none"));
});

test("the briefing says only what is on the board", () => {
  const tasks = [task("a", "b"), task("b", "c"), you("c", { title: "Switch positions", question: "Switch kahan?" })];
  const facts = briefFacts(toAppState({ today: TODAY, kind: "story", contacts: [], tasks, promises: [] }));
  expect(facts).toMatchObject({ yours: { title: "Switch positions", waiting: 2 }, canCall: [], open: 3 });
  expect(briefText(facts, "en-IN")).toBe(
    "2 tasks are waiting for your answer about Switch positions. They asked: Switch kahan? There is nobody to call today.");
  expect(briefText(facts, "hi-IN")).toContain("2 काम");
});
