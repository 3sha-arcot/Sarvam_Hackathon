import { expect, test } from "vitest";
import { KITCHEN, OTHERS } from "../components/fixtures";
import { boardAnswer } from "./board-questions";
import { pakkuAnswer, sampleTopic } from "./pakku";

test("a Hinglish question finds the user's indirect impact regardless of selected task", () => {
  const topic = sampleTopic("Mere saare kaam mein sabse bada blocker kaun hai?");
  expect(topic).toBe("boardBlocker");
  for (const task of KITCHEN.you.tasks) {
    expect(pakkuAnswer(KITCHEN.you, task, topic, null)).toContain("You. 2 open tasks");
  }
  expect(boardAnswer(KITCHEN.you, "boardMine").tasks.map(t => t.id)).toEqual(["switches"]);
  expect(boardAnswer(KITCHEN.answered, "boardMine").tasks).toEqual([]);
});

test("counts independent chains by contact ID and reports ties for different people", () => {
  const state = KITCHEN.electrician;
  const [child, root] = state.tasks;
  const tasks = [...state.tasks, { ...child, id: "light", blockedBy: "power" }, { ...root, id: "power" }];
  expect(boardAnswer({ ...state, tasks }, "boardBlocker").text).toContain("2 open tasks");
  tasks[3].contactId = "different";
  expect(boardAnswer({ ...state, tasks }, "boardBlocker").text).toContain("2 tied");
  tasks[3].status = "stopped";
  expect(boardAnswer({ ...state, tasks }, "boardBlocker").text).toContain("stopped");
  expect(boardAnswer(OTHERS.loop, "boardBlocker").text).toContain("circular");
});

test("uses the board clock and excludes closed work", () => {
  const board = KITCHEN.due;
  const late = { ...board.tasks[0], id: "late", due: "2026-12-01" };
  const s = { ...board, tasks: [...board.tasks, late, { ...late, id: "done", status: "done" as const }] };
  expect(boardAnswer(s, "boardLate").tasks).toEqual([late]);
  expect(boardAnswer(s, "boardToday").tasks).toEqual(board.tasks);
  expect(boardAnswer(s, "boardUndated").tasks).toEqual([]);
  expect(sampleTopic("Who is blocking me?")).toBe("blocker");
  expect(sampleTopic("more", "boardLate")).toBe("boardLate");
});
