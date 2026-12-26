import { expect, test } from "vitest";
import { wrapWords } from "./game-card";

const upTo = (n: number) => (line: string) => line.length <= n;
test("a long excuse breaks between words and says when it was cut", () => {
  expect(wrapWords("Kapda nahi aaya bhaiya", upTo(11), 3)).toEqual(["Kapda nahi", "aaya bhaiya"]);
  expect(wrapWords("ek do teen char", upTo(2), 2)).toEqual(["ek", "do…"]);
});
test("Hindi letters stay whole", () => {
  const text = "मिस्त्री क्षमा कीजिए";
  expect(wrapWords(text, upTo(8), 3).join(" ")).toBe(text);
});
