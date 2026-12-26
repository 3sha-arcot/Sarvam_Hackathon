import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { z } from "zod";
import { resolveDate } from "../core/dates";
import { DAYS, NO_DAY, NUMBERS, readDay, toDay, type PickedDay } from "./day";
import { askPrism } from "./prism";
import { askJson, blank } from "./sarvam";

const upstream = vi.fn();
const input = { task: "Kitchen cabinets", lastPromise: null, conversation: "Contact: Haan ji\nContact: Wiring hi nahi hui", lines: ["Haan ji", "Wiring hi nahi hui"] };
// `confidence` is deliberately different, because we must not use it.
const prism = (choice = "blocked") => Response.json({ model: "sarvam-prism", answers: {
  reply_type: { type: "choice", choice, confidence: 0.76, probabilities: {
    firm: 0.05, vague: 0.05, blocked: 0.8, done: 0.04, refused: 0.03, opt_out: 0.03 } },
  stuck_with: { type: "choice", choice: "another_worker", confidence: 0.6, probabilities: {
    contact: 0.1, another_worker: 0.7, supplier: 0.1, customer: 0.05, unclear: 0.05 } },
  reminder: { type: "choice", choice: "yes", confidence: 0.7, probabilities: { yes: 0.8, no: 0.1, not_asked: 0.1 } },
  quote: { type: "choice", choice: "line1", confidence: 0.7, probabilities: { line0: 0.1, line1: 0.8, line2: 0.1 } },
  day: { type: "choice", choice: "none", confidence: 0.8, probabilities: { ...Object.fromEntries(Object.keys(DAYS).map((d) => [d, 0.01])), none: 0.9 } },
  number: { type: "choice", choice: "n2", confidence: 0.4, probabilities: { ...Object.fromEntries(Object.keys(NUMBERS).map((n) => [n, 0.01])), n2: 0.5 } },
} });
const chat = (content: string | null) => Response.json({ choices: [{ message: { content } }] });

beforeEach(() => {
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("SARVAM_API_KEY", "secret-key");
  vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 500 });
  upstream.mockReset();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test("reads the probability of the chosen answer, not the rescaled confidence", async () => {
  upstream.mockResolvedValue(prism());
  expect(await askPrism(input)).toEqual({ reply: "blocked", p: 0.8, stuckWith: "another_worker", stuckP: 0.7, day: { day: "none", p: 0.9, number: "n2", numberP: 0.5, days: expect.objectContaining({ none: 0.9, kal: 0.01 }), numbers: expect.objectContaining({ n2: 0.5 }) }, nudgeOk: true, quote: "Wiring hi nahi hui" });
});

test("sends only the keys Prism allows", async () => {
  upstream.mockResolvedValue(prism());
  await askPrism(input);
  const [url, init] = upstream.mock.calls[0];
  expect(url).toBe("https://api.sarvam.ai/v2/systemone");
  expect(init.headers["api-subscription-key"]).toBe("secret-key");
  const body = JSON.parse(init.body);
  expect(Object.keys(body)).toEqual(["model", "state", "questions"]);
  for (const q of Object.values(body.questions)) expect(Object.keys(q as object).sort()).toEqual(["criteria", "instructions", "type"]);
});

test("refuses an answer that isn't one of ours", async () => {
  upstream.mockResolvedValue(prism("maybe"));
  await expect(askPrism(input)).rejects.toThrow();
});

test("tries again once when Sarvam is busy, but not when the request is wrong", async () => {
  upstream.mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(prism());
  expect((await askPrism(input)).reply).toBe("blocked");
  upstream.mockReset().mockResolvedValue(new Response("secret-key", { status: 422 }));
  await expect(askPrism(input)).rejects.toThrow("Sarvam /v2/systemone returned 422");
  expect(upstream).toHaveBeenCalledTimes(1);
});

test("a form that doesn't fit is asked for once more, then given up", async () => {
  const form = z.object({ n: z.number() });
  upstream.mockResolvedValueOnce(chat("Sure! Here it is")).mockResolvedValueOnce(chat('{"n":2}'));
  expect(await askJson(form, "s", "u")).toEqual({ n: 2 });
  upstream.mockReset().mockImplementation(async () => chat(null));
  await expect(askJson(form, "s", "u")).rejects.toThrow("didn't fill in the form");
  expect(upstream).toHaveBeenCalledTimes(2);
});

/** What Prism says, with its first day and number as its picks. */
function prismSaid(days: Partial<PickedDay["days"]>, numbers: Record<string, number>): PickedDay {
  const [[day, p], [number, numberP]] = [Object.entries(days)[0], Object.entries(numbers)[0]];
  const none = Object.fromEntries(Object.keys(DAYS).map((d) => [d, 0])) as PickedDay["days"];
  return { day: day as PickedDay["day"], p, number, numberP, days: { ...none, ...days }, numbers };
}

test.each<[PickedDay["day"], number, string, number, object]>([
  ["guruvaar", 0.75, "n5", 0.1, { word: "guruvaar", tense: "future" }],
  ["kal", 0.9, "n1", 0.9, { word: "kal", tense: "future" }],
  ["in_days", 0.9, "n2", 0.75, { inDays: 2, tense: "future" }],
  ["date", 0.9, "n28", 0.9, { dayOfMonth: 28, tense: "future" }],
  ["guruvaar", 0.74, "n5", 0.9, {}], ["in_days", 0.9, "n7", 0.33, {}], ["date", 0.5, "n5", 0.9, {}], // not sure enough
  ["none", 0.99, "n2", 0.9, {}], ["two", 0.99, "n1", 0.9, {}],
])("day %s at %d with number %s at %d", (day, p, number, numberP, expected) => {
  const said = prismSaid({ [day]: p }, { [number]: numberP });
  expect(toDay(said)).toEqual({ ...NO_DAY, ...expected });
  expect(toDay(said, "2026-12-30")).toEqual({ ...NO_DAY, ...expected }); // knowing the day never makes it bolder
});

test("answers that mean the same date count together", () => {
  // A real call: he said "parso pakka", and the agent said it back as "shukravaar". Prism's own numbers.
  const parso = prismSaid({ parso: 0.72, in_days: 0.18, shukravaar: 0.05, none: 0.01, guruvaar: 0.01 }, { n2: 0.25, n5: 0.24, n4: 0.19 });
  expect(toDay(parso)).toEqual(NO_DAY);
  expect(toDay(parso, "2026-12-30")).toEqual({ ...NO_DAY, word: "parso", tense: "future" }); // Wednesday, so Friday is parso
  const friday = prismSaid({ parso: 0.6, shukravaar: 0.3 }, { n2: 0.25 });
  expect(toDay(friday, "2026-12-30").word).toBe("parso");
  expect(toDay(friday, "2026-12-28")).toEqual(NO_DAY); // on a Monday, those are two different days
});

test("two different dates never add up", () => {
  expect(toDay(prismSaid({ kal: 0.45, parso: 0.45 }, { n1: 0.9 }), "2026-12-30")).toEqual(NO_DAY);
  expect(toDay(prismSaid({ in_days: 0.7, date: 0.2 }, { n5: 0.9 }), "2026-12-30")).toEqual(NO_DAY); // 4 January or 5 January
});

describe("the month comes from the words", () => {
  const on = (n: number, p = 0.87) => prismSaid({ date: 0.9 }, { [`n${n}`]: p });
  // Prism's own numbers on 26 December 2026: it was 0.62 sure of the 30 in the first line, and 0.46 in the second.
  test.each([
    [on(30, 0.62), "Wiring 30 December tak pakka", "2026-12-30"], [on(30, 0.46), "30 December ko 2 switch laga dunga", "2026-12-30"],
    [on(30, 0.73), "sink ka nal 30 tarikh tak pakka", "2026-12-30"], [on(4), "Painting 4 March tak pakka", "2027-03-04"],
    [on(20), "Tiles 20 February tak", "2027-02-20"], [on(30), "tees December tak", "2026-12-30"], [on(4), "28 December nahi, 4 tarikh tak", "2027-01-04"],
    [on(28), "28 tarikh tak", "2026-12-28"], [prismSaid({ budhvaar: 0.9 }, { n1: 0.2 }), "Wednesday 3 March tak", "2027-03-03"],
    [prismSaid({ budhvaar: 0.9 }, { n1: 0.2 }), "20 December nahi hua, budhvaar tak", "2026-12-30"],
  ])("%#: %s", (said, words, due) => {
    const { day, date } = readDay(said, words, "2026-12-26");
    expect(date ?? resolveDate(day, "2026-12-26")).toBe(due);
    if (day !== NO_DAY) expect(resolveDate(day, "2026-12-26")).toBe(due); // both always say the same day
  });
  test.each([
    [on(20), "20 December tak"], [on(2, 0.5), "30 December ko 2 switch"], [on(4), "28 December tak, ya 4 ko"], [on(5), "05/02/2027 tak"],
    [on(4), "4 tarikh, March mein"], [on(4), "4 March, nahi 4 April"], [prismSaid({ budhvaar: 0.9 }, { n1: 0.2 }), "budhvaar 4 March"],
    [prismSaid({ two: 0.9 }, { n3: 0.9 }), "2 ya 3 January"], [prismSaid({ date: 0.6 }, { n30: 0.9 }), "30 December tak mushkil hai"],
  ])("%#: asks when it isn't clear: %s", (said, words) => expect(readDay(said, words, "2026-12-26")).toEqual({ day: NO_DAY, date: null }));
  test("a yes to the agent's date is that date", () => {
    expect(readDay(on(20), "Haan ji", "2026-12-26", "Agent: 20 February tak?\nContact: Haan ji").date).toBe("2027-02-20");
    expect(readDay(on(4), "Haan ji", "2026-12-26", "Agent: 4 March tak?\nContact: Haan ji")).toEqual({ day: NO_DAY, date: "2027-03-04" }); // too far for a call, so it asks
  });
  test("a month needs the day it was said", () => {
    expect(readDay(on(4), "4 March tak", undefined)).toEqual({ day: NO_DAY, date: null });
    expect(readDay(on(4), "4 tarikh tak", undefined).day.dayOfMonth).toBe(4);
  });
});

test.each([["null", null], [" None. ", "None."], ["", null], [null, null], ["...", null], ["वायरिंग", "वायरिंग"], ["Noneya tailor", "Noneya tailor"], [" Wiring ", "Wiring"]])(
  "blank(%j) is %j", (s, expected) => expect(blank(s)).toBe(expected));
