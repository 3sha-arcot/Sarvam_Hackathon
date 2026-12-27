import { expect, test } from "vitest";
import { KITCHEN } from "../components/fixtures";
import { pathTo, timeline } from "./recovery";
import { resolveEarlier } from "./resolve-today";

const board = KITCHEN.you;
const steps = pathTo(board.tasks, "cabinets").steps;
const days = { switches: "3", wiring: "1", cabinets: "2" };
const plan = timeline(board.today, "2027-01-03", steps, days)!;

test("resolving today moves all finish dates without shortening later work", () => {
  const original = structuredClone(plan);
  const result = resolveEarlier(plan, 0)!;
  expect(result).toMatchObject({ saved: 3, finish: "2027-01-02", slack: 1, latestResolution: "2026-12-31" });
  expect(result.steps.map(s => s.after)).toEqual(["2026-12-30", "2026-12-31", "2027-01-02"]);
  expect(resolveEarlier(plan, 1)).toMatchObject({ saved: 2, slack: 0, finish: "2027-01-03" });
  expect(resolveEarlier(plan, 3)).toMatchObject({ saved: 0, slack: plan.slack, finish: plan.finish });
  expect(plan).toEqual(original);
});

test("a missed target stays visible when resolving today is insufficient", () => {
  const late = timeline(board.today, "2027-01-01", steps, days)!;
  expect(resolveEarlier(late, 0)).toMatchObject({ latestResolution: null, slack: -1 });
  const sameDay = timeline(board.today, board.today, steps, { ...days, switches: "0" })!;
  expect(resolveEarlier(sameDay, 0)?.saved).toBe(0);
});

test("a standalone task has no blocker and impossible resolution times are rejected", () => {
  expect(resolveEarlier(timeline(board.today, board.today, steps.slice(-1), days)!, 0)).toBeNull();
  for (const n of [-1, 1.5, 4, NaN]) expect(resolveEarlier(plan, n)).toBeNull();
});
