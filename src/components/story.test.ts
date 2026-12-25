import { expect, test } from "vitest";
import type { AppState } from "@/contracts/types";
import { KITCHEN, OTHERS } from "./fixtures";
import { nextDay, nothingToday, scriptsToTry } from "./story";

test.each<[string, AppState, string | null, boolean]>([
  ["a promise for Wednesday", KITCHEN.promised, "2026-12-30", true],
  ["Wednesday, and you haven't said if it's done", KITCHEN.due, null, false],
  ["someone to call", KITCHEN.electrician, null, false],
  ["it's waiting for you", KITCHEN.you, null, false],
  ["you answered, and he was already called today", KITCHEN.answered, "2026-12-31", true],
  ["Thursday, and he can be called again", KITCHEN.thursday, null, false],
  ["a loop: another day won't help, but you can decide", OTHERS.loop, null, false],
  ["done", OTHERS.done, null, true],
])("%s", (_, state, day, nothing) => {
  expect(nextDay(state)).toBe(day);
  expect(nothingToday(state)).toBe(nothing);
});

test("a reminder they agreed to comes a day before", () => {
  const [task] = KITCHEN.promised.tasks;
  const s = (today: string, nudgeOk: boolean) => ({ ...KITCHEN.promised, today, tasks: [{ ...task, nudgeOk }] });
  expect(nextDay(s("2026-12-28", true))).toBe("2026-12-29");
  expect(nextDay(s("2026-12-29", true))).toBe("2026-12-30"); // reminded today
  expect(nextDay(s("2026-12-28", false))).toBe("2026-12-30");
});

test("the soonest day wins", () => {
  const [task] = KITCHEN.promised.tasks;
  const later = { ...task, id: "later", due: "2027-01-05" };
  expect(nextDay({ ...KITCHEN.promised, tasks: [later, task], plan: { [task.id]: "wait", later: "wait" } })).toBe("2026-12-30");
});

test("the first way a call can go moves the story on", () => {
  const [cabinets, wiring] = KITCHEN.electrician.tasks;
  expect(scriptsToTry(cabinets)[0]).toEqual([expect.stringMatching(/wiring/i), "Electrician ke paas."]);
  expect(scriptsToTry(wiring)[0]).toEqual([expect.stringMatching(/switch/i), "Customer ke paas hi."]);
  expect(scriptsToTry(KITCHEN.thursday.tasks[1])[0][0]).toMatch(/parso/i); // he has your answer now
  expect(scriptsToTry({ ...cabinets, title: "Blouse" })).toHaveLength(3);
});
