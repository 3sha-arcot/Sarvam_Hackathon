import { beforeEach, expect, test, vi } from "vitest";
import { copyOf, read } from "./pet/store";
import { inOrder, itHelped, type Why } from "./stuck-store";

const list = (["decide", "words", "look", "later", "mood"] as Why[]).map((why) => ({ why }));
const order = (helped: Partial<Record<Why, number>>) => inOrder(list, helped).map((x) => x.why);

beforeEach(() => {
  const kept = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal("window", new EventTarget());
});

test("the order changes only after three answers", () => {
  expect(order({ later: 2 })).toEqual(["decide", "words", "look", "later", "mood"]);
  expect(order({ later: 2, look: 1 })).toEqual(["later", "look", "decide", "words", "mood"]);
});
test("what helped is counted here, and isn't in the copy your account gets", () => {
  itHelped("look"); itHelped("look");
  expect(read().helped).toEqual({ look: 2 });
  expect(JSON.stringify(copyOf(read()))).not.toContain("helped");
});
