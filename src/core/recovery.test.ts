import { expect, test } from "vitest";
import { KITCHEN, OTHERS } from "../components/fixtures";
import { forecast, pathTo, report, timeline } from "./recovery";

const board = KITCHEN.you;
const chain = pathTo(board.tasks, "cabinets").steps;
const days = { cabinets: "2", wiring: "1", switches: "0" };

test("work forwards over New Year and backwards from the requested deadline", () => {
  expect(chain.map(t => t.id)).toEqual(["switches", "wiring", "cabinets"]);
  expect(forecast(board.today, "2027-01-01", chain, days)).toEqual({
    finish: "2027-01-02", slack: -1, latestStart: "2026-12-29", delayed: "2027-01-04",
  });
  expect(forecast(board.today, "2027-01-04", chain, days)?.slack).toBe(2);
  expect(pathTo(KITCHEN.answered.tasks, "cabinets").steps.map(t => t.id)).toEqual(["wiring", "cabinets"]);
});
test("a dependency loop or a missing or stopped prerequisite has no forecast", () => {
  expect(pathTo(OTHERS.loop.tasks, "cabinets").problem).toBe("loop");
  expect(pathTo(board.tasks.slice(0, 1), "cabinets").problem).toBe("blocked");
  expect(pathTo(board.tasks.map(t => ({ ...t, status: "stopped" })), "cabinets").problem).toBe("blocked");
});
test.each(["", "1.2", "-1", "366", "NaN"])("reject unknown or invalid duration %s", wiring => {
  expect(forecast(board.today, "2027-01-01", chain, { ...days, wiring })).toBeNull();
});
test("don't turn estimates or unverified promises into results", () => {
  expect(forecast(board.today, "2027-02-30", chain, days)).toBeNull();
  expect(report(KITCHEN.promised)).toMatchObject({ kept: 0, missed: 0, unverified: 1 });
  expect(report(board)).toMatchObject({ decisions: 1, waiting: 2, missed: 1 });
  expect(report(KITCHEN.answered)).toMatchObject({ decisions: 0, waiting: 1 });
});

test("repeating the same deadline is not a reschedule", () => {
  const p = board.promises[0];
  expect(report({ ...board, promises: [p, p] }).rescheduled).toBe(0);
  expect(report({ ...board, promises: [p, { ...p, due: "2027-01-05" }] }).rescheduled).toBe(1);
});

test("a milestone takes no time and changing wiring moves the cabinets", () => {
  const original = timeline(board.today, "2027-01-01", chain, days)!;
  expect(original).toMatchObject({ deadline: 2, span: 3, finish: "2027-01-02" });
  expect(original.bars.map(b => [b.start, b.duration])).toEqual([[0, 0], [0, 1], [1, 2]]);
  const later = timeline(board.today, "2027-01-01", chain, { ...days, wiring: "2" })!;
  expect(later.bars[2]).toMatchObject({ from: "2027-01-01", until: "2027-01-03" });
  expect(board.tasks[0].due).toBeNull();
});

test("no guessed bars for unknown time and no division by zero on same-day work", () => {
  expect(timeline(board.today, board.today, chain, {})).toBeNull();
  expect(timeline(board.today, board.today, chain, { cabinets: "0", wiring: "0", switches: "0" }))
    .toMatchObject({ span: 1, deadline: 0, finish: board.today });
});
