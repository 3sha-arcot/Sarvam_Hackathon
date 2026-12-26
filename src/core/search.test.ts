import { describe, expect, it } from "vitest";
import { alikeNames, rank, wordScore, type Entry } from "./search.ts";

const entry = (id: string, text: string): Entry =>
  ({ id, text, taskId: id, title: "", contactName: null, quote: text, saidOn: null });

describe("finding what was said", () => {
  const all = [entry("a", "Carpenter. Cabinets. Budhvaar tak pakka"), entry("b", "Carpenter. Cabinets. Hinges nahi aaye")];
  it("finds nothing for a question with only common words", () => expect(rank(all, "what did they say about it", null)).toEqual([]));
  it("reads digits in any script", () => expect(wordScore("२५००", "Gas 2500 rupaye")).toBe(1));
  it("puts the newer one first only when both are equally close", () => {
    expect(rank(all, "carpenter", null).map((h) => h.id)).toEqual(["b", "a"]);
    expect(rank(all, "carpenter budhvaar", null)[0].id).toBe("a");
  });
  it("leaves out what is far in meaning", () => {
    const [hit, ...rest] = rank(all, "kitchen storage", (e) => (e.id === "a" ? 0.7 : 0.1));
    expect(hit).toMatchObject({ id: "a", by: "meaning" });
    expect(rest).toEqual([]);
  });
});

it.each([
  ["Wiring", "Electrical wiring", true], ["AC servicing", "AC servicing", true],
  ["Kitchen cabinets", "Kitchen sink", false], ["Wiring", "Curtains", false],
])("%s and %s", (a, b, same) => expect(alikeNames(a, b)).toBe(same));
