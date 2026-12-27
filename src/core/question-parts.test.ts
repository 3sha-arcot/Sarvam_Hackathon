import { expect, test } from "vitest";
import { joinAnswers, looksMany, ownWords, roomFor, splitPlainly } from "./question-parts";

const long = "Switch kahan, kitne, aur kaunsa colour?";
test("splits into the asker's own words", () => expect(splitPlainly(long)).toEqual(["Switch kahan", "kitne", "kaunsa colour"]));
test.each([["Switch kahan lagane hain?", false], ["Kaunsa colour?", false], [long, true], ["Kahan? Kab?", true], ["रंग कौन सा और कितना?", true]])(
  "%s: more than one question is %s", (q, many) => expect(looksMany(q)).toBe(many));
test("a word that wasn't asked spoils it", () => {
  expect(ownWords(long, ["Switch kahan", "kitne", "kaunsa colour?"])).toEqual(["Switch kahan", "kitne", "kaunsa colour"]);
  expect(ownWords(long, ["Switch kahan", "kitne paise"])).toEqual([]);
  expect(ownWords(long, ["kitne", "Switch kahan"])).toEqual([]); // out of order
  expect(ownWords(long, ["Switch kahan", "Switch"])).toEqual([]); // said once, used twice
  expect(ownWords(long, ["Switch kahan"])).toEqual([]);
  expect(ownWords("a, b, c, d", ["a", "b", "c", "d"])).toEqual([]);
  expect(ownWords("Laal aur safed mein se kaunsa?", ["Laal", "safed mein se kaunsa"])).toEqual([]);
});
test("the answers always fit in the 300 letters an answer can have", () => {
  const parts = ["Switch kahan", "kitne", "kaunsa colour"], room = roomFor(parts);
  const full = joinAnswers(parts, parts.map(() => "x".repeat(room)));
  expect(full.length).toBeLessThanOrEqual(300);
  expect(full.length).toBeGreaterThan(280);
  expect(roomFor(["a".repeat(140), "b".repeat(140)])).toBe(0); // no room left to answer
});
test("joins what you answered and leaves out what you skipped", () => {
  expect(joinAnswers(["Switch kahan", "kitne", "kaunsa colour"], ["Fridge ke paas.", "", "Safed"])).toBe("Switch kahan: Fridge ke paas. kaunsa colour: Safed.");
  expect(joinAnswers(["a", "b"], ["", " "])).toBe("");
});
