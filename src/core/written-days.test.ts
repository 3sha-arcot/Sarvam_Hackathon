import { describe, expect, test } from "vitest";
import type { DayMention } from "../contracts/types.ts";
import { plainDigits } from "./languages.ts";
import { agreedDay, dayWords, writtenDates } from "./written-days.ts";

const NO: DayMention = { word: null, inDays: null, dayOfMonth: null, tense: "unclear" };

test.each([
  ["बुधवार तक पक्का", "budhvaar"], ["ಬುಧವಾರ ಮುಗಿಸುತ್ತೇನೆ", "budhvaar"], ["புதன்கிழமை முடித்துவிடுவேன்", "budhvaar"],
  ["బుధవారానికి అయిపోతుంది", "budhvaar"], ["बुधवारी नक्की", "budhvaar"], ["ਬੁੱਧਵਾਰ ਤੱਕ", "budhvaar"],
  ["বুধবারের মধ্যে", "budhvaar"], ["બુધવાર સુધીમાં", "budhvaar"], ["ബുധനാഴ്ച തീർക്കാം", "budhvaar"],
  ["ବୁଧବାର ସୁଦ୍ଧା", "budhvaar"], ["ஞாயிற்றுக்கிழமை", "ravivaar"], ["செவ்வாய்க்கிழமை", "mangalvaar"], ["വെള്ളിയാഴ്ച", "shukravaar"],
  ["ഞായറാഴ്ച", "ravivaar"], ["इतवार को", "ravivaar"], ["ਵੀਰਵਾਰ", "guruvaar"], ["বৃহস্পতিবার", "guruvaar"], ["By Wednesday", "budhvaar"], ["Budhvaar tak", "budhvaar"],
])("finds the weekday in %s", (text, word) => expect(dayWords(text)).toEqual([{ word, tense: "future" }]));

test.each([
  ["ravivaar", "raviwar", "ravivar", "itwar", "itvaar"], ["somvaar", "somwar", "somwaar", "somvar"], ["mangalvaar", "mangalwar", "mangalwaar"], ["budhvaar", "budhwar", "budhwaar"],
  ["guruvaar", "guruwar", "guruwaar"], ["shukravaar", "shukrawar", "shukrwar"], ["shanivaar", "shaniwar", "Shaniwaar"],
])("%s is the same day in every spelling", (word, ...typed) => {
  for (const day of typed) expect(dayWords(`${day} tak pakka`), day).toEqual([{ word, tense: "future" }]);
});
test("two days are two days, however they are spelled", () =>
  expect(agreedDay({ ...NO, word: "somvaar", tense: "future" }, "Somwar ya shaniwar tak")).toEqual(NO));

test.each(["ನಾಳೆ", "நாளை", "రేపు", "उद्या", "നാളെ", "আগামীকাল", "tomorrow"])("%s can only mean tomorrow", (text) =>
  expect(dayWords(text)).toEqual([{ word: "kal", tense: "future" }]));
test.each(["कल", "কাল", "ਕੱਲ੍ਹ", "kal"])("%s could also mean yesterday, so it isn't clear", (text) =>
  expect(dayWords(text)).toEqual([{ word: "kal", tense: "unclear" }]));
test.each(["ನಿನ್ನೆ", "நேற்று", "గతం నిన్న", "গতকাল"])("%s is in the past", (text) =>
  expect(dayWords(text)).toEqual([{ word: "kal", tense: "past" }]));
test("the day after tomorrow in Tamil isn't also tomorrow", () =>
  expect(dayWords("நாளை மறுநாள்")).toEqual([{ word: "parso", tense: "future" }]));
test("ordinary words aren't days", () => {
  for (const text of ["kalakar", "Somya will call", "cabinets are ready", "thoda time lagega", "सोमेश करेगा", "गुरु जी से पूछो", "ರವಿ ಮಾಡುತ್ತಾನೆ"]) expect(dayWords(text)).toEqual([]);
});

describe("agreedDay", () => {
  const kal: DayMention = { ...NO, word: "kal", tense: "future" };
  test("keeps a day that the words back up", () => expect(agreedDay(kal, "ನಾಳೆ ಬರುತ್ತೇನೆ")).toEqual(kal));
  test("drops a day that the words contradict", () => expect(agreedDay(kal, "ಬುಧವಾರ")).toEqual(NO));
  test("drops a day that was in the past", () => expect(agreedDay(kal, "ನಿನ್ನೆ")).toEqual(NO));
  test("finds a clear day the model missed", () => expect(agreedDay(NO, "ಬುಧವಾರ")).toMatchObject({ word: "budhvaar" }));
  test("never decides an unclear one by itself", () => expect(agreedDay(NO, "কাল")).toEqual(NO));
});

test("reads whole dates, day first, in any digits", () => {
  expect(writtenDates("Delivery 30/12/2026")).toEqual(["2026-12-30"]);
  expect(writtenDates("३० दिसंबर 2026")).toEqual(["2026-12-30"]);
  expect(writtenDates("30th Dec 2026 or 2 January 2027")).toEqual(["2026-12-30", "2027-01-02"]);
  expect(writtenDates("31/02/2027 or 30/12")).toEqual([]);
  expect(plainDigits("২৮")).toBe("28");
});
