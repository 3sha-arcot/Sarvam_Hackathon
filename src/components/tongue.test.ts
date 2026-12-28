import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { LANGS } from "@/core/languages";
import { find } from "../../scripts/words/find.mjs";
import { speaker, type Words } from "./tongue";

const words = (lang: string): Words => JSON.parse(readFileSync(new URL(`./translations/${lang}.json`, import.meta.url), "utf8"));
const gaps = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();
const others = LANGS.filter((l) => l !== "en-IN");
const lines = [...(find() as Map<string, unknown>).keys()];

// If this fails, run scripts/words/translate.mjs. It only asks for what is missing.
test.each(others)("%s has every sentence in the app, with the same gaps", (lang) => {
  const have = words(lang);
  expect(lines.filter((l) => !have[l]?.trim())).toEqual([]);
  expect(lines.filter((l) => gaps(have[l]) !== gaps(l))).toEqual([]);
});

const say = speaker({
  "Kitchen cabinets": "K", "Wiring": "W", "Wednesday": "Budh", "December": "Dis", "the {0}": "{0}", "carpenter": "badhai", "{0} and {1}": "{0} aur {1}",
  "You can call today about {0}.": "{0} par call.", "There is nobody to call today.": "Koi nahi.", "They asked: {0}": "Sawal: {0}", "We called {0} times": "{0} baar",
});
test("a sentence is said in the other language, with what changes inside it", () => {
  expect(say("Kitchen cabinets")).toBe("K");
  expect(say("  Kitchen cabinets ")).toBe("  K ");
  expect(say(": Kitchen cabinets")).toBe(": K");
  expect(say("We called 3 times")).toBe("3 baar");
  expect(say("You can call today about Kitchen cabinets, Wiring and the carpenter.")).toMatch(/K/);
  expect(say("Wednesday 30 December")).toBe("Budh 30 Dis");
});
test("several sentences in one paragraph are said one by one", () => {
  expect(say("You can call today about Wiring. There is nobody to call today.")).toBe("W par call. Koi nahi.");
  expect(say("They asked: Switch kahan? There is nobody to call today.")).toContain("Koi nahi.");
});
test("sentences that only stand together, a note in brackets and a short day", () => {
  const two = speaker({ "Nothing yet. Give it work.": "Kuch nahi. Kaam do.", "Your board is deleted after {0}.": "{0} ke baad.", "We keep a count.": "Ginti.", "Record": "Bolo", "Mon": "Som" });
  expect(two("Pakku. Nothing yet. Give it work.")).toBe("Pakku. Kuch nahi. Kaam do.");
  expect(two("Your board is deleted after Friday. We keep a count.")).toBe("Friday ke baad. Ginti.");
  expect(two("Record (27s)")).toBe("Bolo (27s)");
  expect(two("Mon 28")).toBe("Som 28");
});
test("people's own words are left alone", () => {
  expect(say("Fridge ke paas, do switch")).toBeNull();
  expect(say("Ravi and Sons")).toBeNull();
  expect(say("30")).toBeNull();
});
test("in a right-to-left language, what changes can't jump around in the line", () => {
  expect(speaker({ "We called {0} times": "{0} baar" }, true)("We called 3 times")).toBe("\u20683\u2069 baar");
});
