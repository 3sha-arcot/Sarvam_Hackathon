import { expect, test } from "vitest";
import type { AppState } from "@/contracts/types";
import { KITCHEN, OTHERS } from "./fixtures";
import { linesToTry, nextDay, nothingToday } from "./story";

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

test("the first answer to try moves the story on", () => {
  const [cabinets, wiring] = KITCHEN.electrician.tasks;
  expect(linesToTry(cabinets)[0]).toMatch(/wiring/i);
  expect(linesToTry(wiring)[0]).toMatch(/switch/i);
  expect(linesToTry(KITCHEN.thursday.tasks[1])[0]).toMatch(/parso/i); // he has your answer now
  expect(linesToTry({ ...cabinets, title: "Blouse" })).toHaveLength(3);
});
