import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Turn } from "@/contracts/types";
import { draftTask } from "./draft";
import { exactQuote } from "./quote";
import { transcribe } from "./transcribe";
import { understand } from "./understand";
import { writeWav } from "./wav";

const upstream = vi.fn();
const NO_DAY = { word: null, inDays: null, dayOfMonth: null, tense: "unclear" };
const turns: Turn[] = [
  { who: "agent", text: "Kab tak ho jayega?" }, { who: "contact", text: "Bhaiya, wiring hi nahi hui." },
  { who: "agent", text: "Yeh kiske paas ruka hai?" }, { who: "contact", text: "Electrician ke paas." },
];
const details = { day: NO_DAY, reason: "wiring baaki hai", blockerTitle: "Wiring", blockerContact: "Electrician",
  question: " ", nudgeOk: null, quote: "wiring hi nahi hui" };

/** Answers each Sarvam address with whatever the test needs. */
function sarvamSays(form: unknown, reply = "blocked") {
  upstream.mockImplementation(async (url: string) => Response.json(url.endsWith("systemone")
    ? { answers: { reply_type: { choice: reply, probabilities: { firm: 0, vague: 0, blocked: 0, done: 0, refused: 0, opt_out: 0, [reply]: 0.9 } },
        stuck_with: { choice: "another_worker", probabilities: { contact: 0, another_worker: 0.8, supplier: 0, customer: 0, unclear: 0.2 } } } }
    : { choices: [{ message: { content: JSON.stringify(form) } }] }));
}
const sent = (part: string) => JSON.parse(upstream.mock.calls.find(([url]) => url.includes(part))![1].body);

beforeEach(() => {
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "secret-key");
  upstream.mockReset();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test("Prism judges the reply and 105B fills in the details", async () => {
  sarvamSays(details);
  expect(await understand({ task: "Kitchen cabinets", lastPromise: "Budhvaar tak", turns })).toEqual({
    reply: "blocked", p: 0.9, stuckWith: "another_worker", stuckP: 0.8, day: NO_DAY, reason: "wiring baaki hai",
    blockerTitle: "Wiring", blockerContact: "Electrician", question: null, nudgeOk: null, quote: "wiring hi nahi hui",
  });
  expect(sent("systemone").state.contact_words).toBe("Bhaiya, wiring hi nahi hui.\nElectrician ke paas.");
  expect(sent("chat").reasoning_effort).toBeNull();
});

test("the agent's words are never quoted as the contact's", async () => {
  sarvamSays({ ...details, quote: "Kab tak ho jayega?" });
  const { quote } = await understand({ task: "Kitchen cabinets", lastPromise: null, turns });
  expect(quote).toBe("Electrician ke paas.");
});

test("someone who says nothing costs nothing", async () => {
  const said = await understand({ task: "Kitchen cabinets", lastPromise: null, turns: [turns[0]] });
  expect(said).toMatchObject({ reply: "vague", quote: "" });
  expect(upstream).not.toHaveBeenCalled();
});

test("with the fakes on, nothing is sent", async () => {
  vi.stubEnv("SARVAM_FAKE", "1");
  expect(await understand({ task: "Kitchen cabinets", lastPromise: null, turns }))
    .toMatchObject({ reply: "blocked", stuckWith: "another_worker", blockerTitle: "Wiring", blockerContact: "Electrician" });
  expect((await draftTask("Cabinet budhvaar tak pakka", "2026-12-28")).due).toBe("2026-12-30");
  expect((await transcribe(new Blob(["x"]))).text).toBeTruthy();
  expect(upstream).not.toHaveBeenCalled();
});

test("a quote must be there word for word", () => {
  const lines = ["Arre, parso pakka ho jayega!", "Haan ji."];
  expect(exactQuote("parso pakka ho jayega", lines)).toBe("parso pakka ho jayega");
  expect(exactQuote("Arre parso pakka", lines)).toBe(lines[0]); // only the comma changed, so show their whole line
  expect(exactQuote("Parso zaroor kar dunga", lines)).toBe(lines[0]); // invented, so dropped
  expect(exactQuote("", ["Haan ji."])).toBe("Haan ji.");
  expect(exactQuote("परसों पक्का", ["परसों पक्का हो जाएगा।"])).toBe("परसों पक्का");
});

const kal = { ...NO_DAY, word: "kal", tense: "future" };

test("a draft counts from the day it was said, and code works out the date", async () => {
  sarvamSays({ title: "Blouse stitching", contactName: "Tailor", words: "kal ho jayega", day: kal });
  expect(await draftTask("Blouse kal ho jayega", "2026-12-20")).toEqual({
    title: "Blouse stitching", contactName: "Tailor", words: "kal ho jayega", saidOn: "2026-12-20", day: kal, due: "2026-12-21" });
});

test.each([["past", { ...kal, tense: "past" }], ["unclear", { ...kal, tense: "unclear" }]])(
  "a draft has no date when kal is %s", async (_, day) => {
    sarvamSays({ title: "Blouse", contactName: " ", words: "kal", day });
    expect(await draftTask("Blouse kal", "2026-12-20")).toMatchObject({ due: null, contactName: null });
  });

test("a day the model makes up is refused", async () => {
  sarvamSays({ title: "Blouse", contactName: null, words: "x", day: { ...kal, word: "2026-12-21" } });
  await expect(draftTask("Blouse kal", "2026-12-20")).rejects.toThrow("didn't fill in the form");
});

test("long sound is sent in pieces, and word times count from the real start", async () => {
  const rate = 1000;
  const samples = Int16Array.from({ length: 40 * rate }, (_, i) => (i > 20 * rate && i < 21 * rate ? 0 : i % 2 ? 9000 : -9000));
  let n = 0;
  upstream.mockImplementation(async (_url: string, init: { body: FormData }) => {
    expect(init.body.get("model")).toBe("saaras:v4");
    expect((init.body.get("file") as File).size).toBeLessThanOrEqual(44 + 29 * rate * 2);
    n += 1;
    return Response.json({ transcript: `part${n}`, words: [{ text: `part${n}`, start: 1, end: 2 }, { text: "?", start: null, end: null }] });
  });
  const { text, words } = await transcribe(writeWav({ rate, samples }));
  expect(text).toBe("part1 part2");
  expect(words[0]).toEqual({ text: "part1", start: 1, end: 2 });
  expect(words[1]).toEqual({ text: "?", start: 2, end: 2 }); // Saaras couldn't time it
  expect(words[2].start).toBeGreaterThan(21);
  expect(words[2].start).toBeLessThan(22.1);
});

test("other formats go to Saaras untouched", async () => {
  upstream.mockResolvedValue(Response.json({ transcript: "Kal pakka", words: null }));
  const note = new File(["OggS..."], "note.opus", { type: "audio/ogg" });
  expect(await transcribe(note)).toEqual({ text: "Kal pakka", words: [] });
  expect((upstream.mock.calls[0][1].body.get("file") as File).name).toBe("note.opus");
});
