import { describe, expect, test } from "vitest";
import { safeOptions } from "./options";

const ask = "Switch kahan lagane hain?";
const from = (...options: string[]) => safeOptions(ask, { kind: "choice", options });

describe("answers to start from", () => {
  test("keeps two that differ", () => expect(from("Fridge ke paas", " Counter  ke upar ")).toEqual(["Fridge ke paas", "Counter ke upar"]));
  test("never shows more than two", () => expect(from("Fridge ke paas", "Counter ke upar", "Darwaze ke paas")).toHaveLength(2));
  test("offers nothing when only you can know", () =>
    expect(safeOptions("Khidki badi hai?", { kind: "fact", options: ["Badi wali", "Chhoti wali"] })).toEqual([]));
  test.each([
    "Fridge ke paas, 2 switch", "Fridge ke paas २ switch", "₹500 wala", "Rs mein bata dunga", "Kal laga dijiye", "Friday ko", "शुक्रवार को लगाइए", "कल लगाइए",
    "https://example.com", "me@example.com", "", "...", "x".repeat(81), ask, "switch kahan lagane hain", "fridge ke paas!", "Teen foot", "Do foot rakhiye", "दो फुट", "five wale",
  ])("%j is dropped, and one alone is no choice", (bad) => expect(from("Fridge ke paas", bad)).toEqual([]));
  test.each(["Khidki kitni chaudi hai?", "Aap kab milenge?", "Advance bhej diya kya?", "Saamaan aa gaya?", "How many people?", "कितने लोग हैं?", "नाप क्या है?"])(
    "%j asks for a fact, so code says no even if the model doesn't", (q) =>
      expect(safeOptions(q, { kind: "choice", options: ["Badi wali", "Chhoti wali"] })).toEqual([]));
  test.each(["Switch kahan lagane hain?", "Tiles matt chahiye ya glossy?", "पर्दे किस कपड़े के बनाने हैं?", "Purana kapda phenk dun kya?", "Where should the shelf go?"])(
    "%j is a choice", (q) => expect(safeOptions(q, { kind: "choice", options: ["Pehla wala", "Doosra wala"] })).toHaveLength(2));
  test("a word that only contains a day's name is fine", () =>
    expect(from("Kalakaari wala design", "Saada design")).toEqual(["Kalakaari wala design", "Saada design"]));
});
