// Independent second opinion from Indus Cowork. No network, board, keys or user files.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import type { Task } from "../src/contracts/types.ts";
import { impacts } from "../src/core/impact.ts";
import { planToday } from "../src/core/planner.ts";

const today = "2026-12-29";
const task = (id: string, blockedBy: string | null, owner: Task["owner"]): Task => ({
  id, title: id, owner, blockedBy, status: "open", due: null, calls: 0, lastCall: null,
  contactId: owner === "you" ? null : id, contactName: null, nudgeOk: false,
  question: owner === "you" ? "Where should the kitchen switches go?" : null, answer: null,
});
const tasks = [
  task("cabinets", "wiring", "contact"),
  task("wiring", "switch_position", "contact"),
  task("switch_position", null, "you"),
];
const board = new Map(tasks.map(t => [t.id, t]));

if (process.argv[2] === "--check") {
  const reply = JSON.parse(readFileSync(0, "utf8"));
  const [impact] = impacts(tasks, today);
  const { question, ...facts } = reply;
  assert.deepEqual(facts, {
    blocker: impact.rootId, action: planToday(board, impact.rootId, today),
    waiting: impact.downstream, due: null, outreach: [],
  });
  // A question can be followed by a sentence explaining why the answer matters.
  assert.ok(typeof question === "string" && question.length <= 140 &&
    /^[^?]+\?[^?]*$/u.test(question.trim()), "Expected one short question");
  console.log("Facts match the planner. Review the draft question by hand:", question);
} else {
  console.log(`Review this fictional Kal Pakka kitchen board using only the data below. Do not use tools, contact anyone or change anything. Identify the root blocker. List all other tasks waiting on it directly or indirectly, sorted by ID. No date has been promised. Ask the owner one short natural Hinglish question in Roman script to unblock the work without guessing an answer. Return only a JSON object with keys blocker (task ID), action (ask_you_for_input, wait_for_blocker or call_them), waiting (ID array), due (date or null), outreach (empty array), question (max 140 characters).
${JSON.stringify(tasks.map(({ id, owner, blockedBy, question, due }) => ({ id, owner, blockedBy, question, due })))}`);
}
