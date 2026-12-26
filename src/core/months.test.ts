import { expect, test } from "vitest";
import { datesIn } from "./months.ts";

const SAID = "2026-12-26"; // a Saturday
const found = (text: string, saidOn: string | null = SAID) => datesIn(text, saidOn).dates.map((d) => `${d.n}: ${d.date}`);

test.each([
  ["Wiring 30 December tak pakka", "30: 2026-12-30"], ["Dec 30 tak", "30: 2026-12-30"], ["30th of Dec.", "30: 2026-12-30"],
  ["4 March tak", "4: 2027-03-04"], ["March ki 4 tarikh", "4: 2027-03-04"], ["4 tarikh March", "4: 2027-03-04"], ["15-Jan ko", "15: 2027-01-15"],
  ["2 farvari tak", "2: 2027-02-02"], ["30 disambar", "30: 2026-12-30"], ["5 May tak", "5: 2027-05-05"], ["26 December", "26: 2026-12-26"],
  ["4 March 2028", "4: 2028-03-04"], ["15/02/2027 tak", "15: 2027-02-15"], ["2027-02-15", "15: 2027-02-15"], ["30 tarikh tak", "30: 2026-12-30"], ["4 tareekh ko", "4: 2027-01-04"],
  ["३० दिसंबर तक", "30: 2026-12-30"], ["४ मार्च तक", "4: 2027-03-04"], ["30 तारीख को", "30: 2026-12-30"], ["4 मार्चपर्यंत", "4: 2027-03-04"], ["30 डिसेंबरला", "30: 2026-12-30"],
  ["৪ মার্চের মধ্যে", "4: 2027-03-04"], ["৩০শে ডিসেম্বর", "30: 2026-12-30"], ["মার্চ ৪", "4: 2027-03-04"], ["৫ জানুয়ারি", "5: 2027-01-05"],
  ["மார்ச் 4க்குள்", "4: 2027-03-04"], ["டிசம்பர் 30-க்குள்", "30: 2026-12-30"], ["మార్చి 4 నాటికి", "4: 2027-03-04"], ["డిసెంబర్ 30", "30: 2026-12-30"],
  ["ಮಾರ್ಚ್ 4ರೊಳಗೆ", "4: 2027-03-04"], ["ಡಿಸೆಂಬರ್ 30", "30: 2026-12-30"], ["മാർച്ച് 4-നകം", "4: 2027-03-04"], ["ഡിസംബർ 30", "30: 2026-12-30"],
  ["4 માર્ચ સુધીમાં", "4: 2027-03-04"], ["30 ડિસેમ્બર", "30: 2026-12-30"], ["4 ਮਾਰਚ ਤੱਕ", "4: 2027-03-04"], ["30 ਦਸੰਬਰ", "30: 2026-12-30"],
  ["4 ମାର୍ଚ୍ଚ ସୁଦ୍ଧା", "4: 2027-03-04"], ["30 ଡିସେମ୍ବର", "30: 2026-12-30"],
])("reads the date in %s", (text, date) => expect(found(text)).toEqual([date]));

test.each([
  ["20 December tak", ["20: null"]], // over, and the next one is a year away
  ["20 November ko bola tha", ["20: null"]], ["31 February", ["31: null"]], ["05/01/2027", ["5: null", "1: null"]], ["3/4 inch pipe", ["3: null", "4: null"]],
  ["30 may be ready", ["30: null"]], ["4 mai de dunga", ["4: null"]], ["4 मे", ["4: null"]],
])("%s isn't clear, so there is no date", (text, dates) => expect(found(text)).toEqual(dates));

test.each(["2 marble slab", "2 decorators", "3 separate switch", "2 marammat", "2 जूनियर", "10.30 baje", "2 switch", "28", "march past", "do din mein"])(
  "%s holds no date", (text) => expect(found(text)).toEqual([]));

test("keeps the time and the number of things apart from the date", () => {
  expect(found("30 December 4 baje, 2 switch")).toEqual(["30: 2026-12-30"]);
  expect(found("December 10:30 baje")).toEqual([]);
  expect(found("28 December nahi, 4 tarikh tak")).toEqual(["28: 2026-12-28", "4: 2027-01-04"]);
});
test("finds a month without a number, but not in “main” or “may be”", () => {
  expect(datesIn("tees December tak", SAID).alone).toEqual([12]);
  expect(datesIn("main 4 tarikh ko may be aaunga, mar gaya, meri jan", SAID).alone).toEqual([]);
  expect(datesIn("30 December tak", SAID).alone).toEqual([]);
});
test("won't pick a year when nobody knows when it was said", () => {
  expect(found("4 March tak", null)).toEqual(["4: null"]);
  expect(found("4 March 2027 tak", null)).toEqual(["4: 2027-03-04"]);
});
