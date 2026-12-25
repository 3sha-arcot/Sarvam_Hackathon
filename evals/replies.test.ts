import { expect, test } from "vitest";
import { replies } from "./data";

test("the reply set is balanced and has no repeats", () => {
  const count = (reply: string) => replies.filter((r) => r.reply === reply).length;
  const each = ["firm", "vague", "blocked", "done", "refused", "opt_out"].map(count);
  expect(new Set(each).size).toBe(1);
  expect(new Set(replies.map((r) => r.id)).size).toBe(replies.length);
  expect(new Set(replies.map((r) => r.words)).size).toBe(replies.length);
});

test("no phone numbers in a public repo", () => {
  for (const r of replies) expect(r.words).not.toMatch(/\d{6,}/);
});
