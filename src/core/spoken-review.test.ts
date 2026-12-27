import { expect, test } from "vitest";
import { LANGS, LANGUAGES } from "./languages";
import { spokenReview } from "./spoken-review";

test.each(LANGS)("review matches voice support for %s", lang => {
  const dated = spokenReview(lang, "Tailor", "Blouse", "2027-01-01");
  const open = spokenReview(lang, "Tailor", "Blouse", null);
  if (!LANGUAGES[lang].voice) {
    expect([dated, open]).toEqual([null, null]);
    return;
  }
  for (const text of [dated, open]) {
    expect(text).toContain("Tailor");
    expect(text).toContain("Blouse");
  }
  expect(open).not.toMatch(/\p{Number}/u);
  expect(dated).toMatch(/\p{Number}/u);
});

test("a missing deadline stays unconfirmed in Bengali", () => {
  expect(spokenReview("bn-IN", "দর্জি", "জামা", null)).toContain("তারিখ এখনও ঠিক হয়নি");
  expect(spokenReview("en-IN", "Tailor", "Blouse", "2026-12-31")).toContain("31 December 2026");
});
