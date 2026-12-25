import { expect, test } from "vitest";
import type { Turn } from "@/contracts/types";
import { addTurn } from "./turns";

const agent = (text: string): Turn => ({ who: "agent", text });
const contact = (text: string): Turn => ({ who: "contact", text });
const all = (turns: Turn[]) => turns.reduce(addTurn, [] as Turn[]);

test("a sentence that arrives in pieces becomes one line", () => {
  // The order Sarvam really sent on Dec 25.
  expect(all([agent("कब तक?"), contact("अरे, जल्दी हो जाएगा।"), agent("कौन से day तक?"),
    contact("अरे, जल्दी हो जाएगा, आप चिंता मत कीजिए।"), agent("कौन से दिन तक?")]))
    .toEqual([agent("कब तक?"), contact("अरे, जल्दी हो जाएगा, आप चिंता मत कीजिए।"), agent("कौन से दिन तक?")]);
});

test("a sentence heard again with small changes becomes one line", () => {
  // Also really sent on Dec 25.
  expect(all([contact("परसों तो पक्का।"), contact("परसों तो पक पक्का हो जाएगा।")]))
    .toEqual([contact("परसों तो पक पक्का हो जाएगा।")]);
  const two = [contact("Kal nahi hoga."), contact("Parso pakka de dunga.")];
  expect(all(two)).toEqual(two);
});

test("different answers are both kept", () => {
  const turns = [contact("haan"), agent("Kab tak?"), contact("kal tak")];
  expect(all(turns)).toEqual(turns);
});

test("an old answer is never rewritten", () => {
  const turns = [contact("haan"), agent("Kab tak?"), contact("kal"), agent("Yaad dila doon?"), contact("haan ji")];
  expect(all(turns)).toEqual(turns);
});
