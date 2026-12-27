import { expect, test } from "vitest";
import { KITCHEN } from "../components/fixtures";
import { compare, delayWarning, sampleTopic } from "./pakku";

test("a decision further up the chain can be the highest risk", () => {
  const board = KITCHEN.you;
  expect(delayWarning(board, board.tasks[0])).toMatchObject({ level: "high", task: { id: "switches" } });
});
test("repeated misses raise a warning while unverified promises don't", () => {
  const board = KITCHEN.promised;
  const p = board.promises[0];
  const check = (kept: boolean | null) => delayWarning({ ...board,
    promises: [{ ...p, kept }, { ...p, id: "another", kept }] }, board.tasks[0]);
  expect(check(null).level).toBe("none");
  expect(check(false).level).toBe("high");
});
test("the combined scenario uses the same baseline and crosses years", () => {
  expect(compare("2026-12-31", 0, 2, 1)).toEqual([
    { finish: "2026-12-31", slack: 0 }, { finish: "2027-01-02", slack: -2 },
    { finish: "2026-12-30", slack: 1 }, { finish: "2027-01-01", slack: -1 },
  ]);
});
test("sample Hinglish questions and followups", () => {
  expect(sampleTopic("Kab tak?")).toBe("deadline");
  expect(sampleTopic("Ab kya karu?")).toBe("next");
  expect(sampleTopic("more", "risk")).toBe("risk");
});
