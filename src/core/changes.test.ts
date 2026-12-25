import { expect, test } from "vitest";
import type { Task } from "../contracts/types.ts";
import { doneChanges, unblockChanges, type Snapshot } from "./changes.ts";

const task = (id: string, edit: Partial<Task> = {}): Task => ({
  id, title: id, owner: "contact", contactId: id, contactName: id, status: "open", due: null, calls: 0,
  lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null, ...edit,
});
const snapshot = (...tasks: Task[]): Snapshot => ({ today: "2026-12-30", kind: "story", contacts: [], promises: [], tasks });

test("only a task inside the loop can go first", () => {
  const [tiles, cabinets, wiring] = [task("Tiles", { blockedBy: "Cabinets" }), task("Cabinets", { blockedBy: "Wiring" }),
    task("Wiring", { blockedBy: "Cabinets" })];
  const s = snapshot(tiles, cabinets, wiring);
  expect(unblockChanges(s, tiles)).toBeNull(); // it only waits for the loop
  expect(unblockChanges(s, cabinets)).toEqual([
    { do: "set_task", id: "Cabinets", set: { blockedBy: null, answer: "Pehle aap apna kaam kar dijiye" } }]);
});

test("finished work is passed on to everyone waiting for it, after what they already had to hear", () => {
  const wiring = task("Wiring");
  const s = snapshot(wiring, task("Cabinets", { blockedBy: "Wiring", answer: "Safed rang" }),
    task("Tiles", { blockedBy: "Wiring" }), task("Paint", { blockedBy: "Wiring", status: "stopped" }), task("Gate"));
  expect(doneChanges(s, wiring, true)).toEqual([
    { do: "set_task", id: "Cabinets", set: { answer: "Safed rang. Wiring ka kaam ho gaya hai" } },
    { do: "set_task", id: "Tiles", set: { answer: "Wiring ka kaam ho gaya hai" } },
    { do: "set_task", id: "Wiring", set: { status: "done" } },
  ]);
  expect(doneChanges(s, wiring, false)).toEqual([{ do: "set_task", id: "Wiring", set: { due: null } }]);
});
