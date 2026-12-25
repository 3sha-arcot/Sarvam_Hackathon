import { expect, test } from "vitest";
import type { Action, AppState } from "@/contracts/types";
import { KITCHEN, OTHERS } from "./fixtures";
import { chains, longDate, nextStep, waitingForYou, who } from "./words";

const all: [string, AppState][] = Object.entries({ ...KITCHEN, ...OTHERS });
const lines = (s: AppState) => s.tasks.map((t) => nextStep(s, t).line);

test("every action has a line, and the fixtures show all of them", () => {
  const every: Record<Action, true> = { nothing: true, wait: true, wait_for_blocker: true, ask_you_for_input: true,
    ask_you_if_done: true, remind_them: true, call_them: true, hand_back: true };
  const shown = new Set(all.flatMap(([, s]) => Object.values(s.plan)));
  expect([...shown].toSorted()).toEqual(Object.keys(every).toSorted());
  for (const [, s] of all) for (const line of lines(s)) expect(line).toMatch(/[.?”]$/);
});

test("the kitchen story reads in the right order", () => {
  expect(lines(KITCHEN.promised)).toEqual(["We’ll check on Wednesday 30 December."]);
  expect(nextStep(KITCHEN.broken, KITCHEN.broken.tasks[0]).acts).toEqual([{ act: "call", label: "Call the carpenter" }]);
  expect(lines(KITCHEN.electrician)).toEqual(["Waiting for the electrician, so we won’t call.", "No date yet."]);
  expect(lines(KITCHEN.you)).toEqual(["Waiting for the electrician, so we won’t call.", "Waiting for you, so we won’t call.",
    "The carpenter and the electrician are both waiting for you."]);
  expect(lines(KITCHEN.answered)[1]).toBe("We called the electrician today. One call a day is the limit.");
});

test("handing back says why, and always leaves you something to do", () => {
  expect(lines(OTHERS.loop)[0]).toMatch(/^The carpenter and the electrician are waiting for each other/);
  expect(lines(OTHERS.stuck)[0]).toBe("We can’t call the electrician again, so this one needs you. Did someone else do it: Wiring?");
  expect(lines(OTHERS.outOfCalls)[0]).toBe("We called 3 times and got no date. This one needs you.");
  const acts = (s: AppState) => s.tasks.map((t) => nextStep(s, t).acts.map((a) => `${a.act}: ${a.label}`).join());
  expect(acts(OTHERS.loop)).toEqual(["unblock: Let the carpenter go first", "unblock: Let the electrician go first"]);
  expect(acts(OTHERS.stuck)).toEqual(["unblock: Yes, it’s done", ""]);
  expect(acts(OTHERS.outOfCalls)).toEqual(["done: It’s done now"]);
});

test("someone outside the loop isn’t blamed for it", () => {
  const [tiles, cabinets] = OTHERS.outside.tasks.map((t) => nextStep(OTHERS.outside, t));
  expect(tiles).toEqual({ line: "Waiting for the carpenter, who is stuck too.", acts: [] });
  expect(cabinets.line).toMatch(/^The carpenter and the electrician are waiting for each other/);
});

test("three people in a loop are all named", () => {
  const [tiles, cabinets, wiring] = OTHERS.outside.tasks;
  const s: AppState = { ...OTHERS.outside, tasks: [tiles, cabinets, { ...wiring, blockedBy: "tiles" }] };
  expect(nextStep(s, tiles).line).toMatch(/^The mason, the carpenter and the electrician are all waiting for each other/);
});

test("chains run from what you want to what holds it up", () => {
  expect(chains(KITCHEN.you).map((c) => c.tasks.map((t) => t.id))).toEqual([["cabinets", "wiring", "switches"]]);
  const loop = chains(OTHERS.loop);
  expect(loop).toHaveLength(1);
  expect(loop[0].tasks).toHaveLength(2);
  expect(loop[0].backTo?.id).toBe("cabinets");
});

test("two tasks waiting for the same thing don’t show it twice", () => {
  const s = KITCHEN.electrician;
  const both = { ...s, tasks: [...s.tasks, { ...s.tasks[0], id: "tiles", title: "Tiles" }] };
  const [first, second] = chains(both);
  expect(first.tasks.map((t) => t.id)).toEqual(["cabinets", "wiring"]);
  expect([second.tasks.map((t) => t.id), second.backTo?.id]).toEqual([["tiles"], "wiring"]);
});

test("jobs get 'the' and names don’t", () => {
  expect([who("Carpenter"), who("AC mechanic"), who("Suresh"), who(null)])
    .toEqual(["the carpenter", "the AC mechanic", "Suresh", "them"]);
  expect(waitingForYou(KITCHEN.promised, KITCHEN.promised.tasks[0])).toBe("This is waiting for you.");
  expect(longDate("2027-01-03")).toBe("Sunday 3 January");
});
