import { expect, test } from "vitest";
import { moreReplies, replies } from "./data";

test.each([["replies", replies], ["more replies", moreReplies]])("%s are balanced and have no repeats", (_, replies) => {
  const count = (reply: string) => replies.filter((r) => r.reply === reply).length;
  const each = ["firm", "vague", "blocked", "done", "refused", "opt_out"].map(count);
  expect(new Set(each).size).toBe(1);
  expect(new Set(replies.map((r) => r.id)).size).toBe(replies.length);
  expect(new Set(replies.map((r) => r.words)).size).toBe(replies.length);
});

test("no phone numbers in a public repo", () => {
  for (const r of [...replies, ...moreReplies]) expect(r.words).not.toMatch(/\d{6,}/);
});
