import { expect, it } from "vitest";
import { saidBy } from "./said";

it("only your approved answer is in your words", () => {
  expect(saidBy({ type: "answer_approved" })).toBe("you");
  expect((["task_added", "corrected", "promise_made", "call_finished"] as const).map((type) => saidBy({ type }))).toEqual(["them", "them", "them", "them"]);
});
