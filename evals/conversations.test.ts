import { expect, test } from "vitest";
import { conversations } from "./conversations";

test("every kind of reply has a conversation, and each one ends with the agent", () => {
  expect(new Set(conversations.map((c) => c.expected.reply)).size).toBe(6);
  for (const c of conversations) expect(c.turns.at(-1)!.who).toBe("agent");
});
