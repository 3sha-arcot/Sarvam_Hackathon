import { REVIEW } from "./review";
import { test, expect } from "vitest";
import { LANGS, LANGUAGES } from "@/core/languages";
import { calendarDate, htmlLanguage, MESSAGES } from "./messages";
import { UI } from "./ui-words";

test.each(LANGS)("%s has complete navigation, intake and review labels", (lang) => {
  for (const map of [UI, MESSAGES, REVIEW]) {
    expect(Object.keys(map[lang])).toEqual(Object.keys(map["en-IN"]));
    for (const message of Object.values(map[lang])) {
      expect(message.trim()).toMatch(LANGUAGES[lang].script);
      expect(message).not.toMatch(/[{}]/);
    }
  }
  expect(Intl.getCanonicalLocales(htmlLanguage(lang))).toHaveLength(1);
  expect(calendarDate("2028-02-29", lang)).toBeTruthy();
});
test("Odia uses the display tag, and the Gregorian story day stays in India", () => {
  expect(htmlLanguage("od-IN")).toBe("or-IN");
  expect(calendarDate("2026-12-30", "en-IN")).toBe("Wednesday 30 December");
  expect(calendarDate("2026-12-30", "hi-IN")).toContain("बुधवार");
});
