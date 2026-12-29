import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Turn } from "@/contracts/types";
import { DAYS, NO_DAY, NUMBERS } from "./day";
import { draftTask } from "./draft";
import { USUAL_JOB } from "./prism";
import { exactQuote } from "./quote";
import { transcribe } from "./transcribe";
import { understand } from "./understand";
import { writeWav } from "./wav";
import { workerNamed } from "./worker";

const upstream = vi.fn();
const turns: Turn[] = [
  { who: "agent", text: "Kab tak ho jayega?" }, { who: "contact", text: "Bhaiya, wiring hi nahi hui." },
  { who: "agent", text: "Yeh kiske paas ruka hai?" }, { who: "contact", text: "Electrician ke paas." },
];
const details = { reason: "wiring baaki hai" };

/** Answers each Sarvam address with whatever the test needs. */
function sarvamSays(form: unknown, { reply = "blocked", stuckWith = "another_worker", day = "none", dayP = 0.9, number = "n1", quote = "line0", blocker = { title: "Wiring", worker: "Electrician" } as object, work = "named", person = "named", job = "other", jobP = 0.9 } = {}) {
  upstream.mockImplementation(async (url: string, init: { body: string }) => Response.json(url.endsWith("systemone")
    ? { answers: { reply_type: { choice: reply, probabilities: { firm: 0, vague: 0, blocked: 0, done: 0, refused: 0, opt_out: 0, [reply]: 0.9 } },
        stuck_with: { choice: stuckWith, probabilities: { contact: 0, another_worker: 0, supplier: 0, customer: 0, unclear: 0.2, [stuckWith]: 0.8 } },
        reminder: { choice: "not_asked", probabilities: { yes: 0, no: 0.1, not_asked: 0.9 } },
        quote: { choice: quote, probabilities: { line0: 0, line1: 0, line2: 0, [quote]: 0.8 } },
        day: { choice: day, probabilities: { ...Object.fromEntries(Object.keys(DAYS).map((d) => [d, 0])), [day]: dayP } },
        number: { choice: number, probabilities: { ...Object.fromEntries(Object.keys(NUMBERS).map((n) => [n, 0])), [number]: 0.9 } },
        work: { choice: work, probabilities: { named: 0.1, missing: 0.1, [work]: 0.9 } },
        person: { choice: person, probabilities: { named: 0.1, missing: 0.1, [person]: 0.9 } },
        job: { choice: job, probabilities: { ...Object.fromEntries(Object.keys(USUAL_JOB).map((j) => [j, 0])), [job]: jobP } } } }
    : { choices: [{ message: { content: JSON.stringify(/"title".*"(worker|question)"/.test(init.body) ? blocker : form) } }] }));
}
const sent = (part: string) => JSON.parse(upstream.mock.calls.find(([url]) => url.includes(part))![1].body);

beforeEach(() => {
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "secret-key");
  upstream.mockReset();
});
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test("Prism judges the reply and 105B fills in the details", async () => {
  sarvamSays(details);
  expect(await understand({ task: "Kitchen cabinets", lastPromise: "Budhvaar tak", turns })).toEqual({
    reply: "blocked", p: 0.9, stuckWith: "another_worker", stuckP: 0.8, day: NO_DAY, reason: "wiring baaki hai",
    blockerTitle: "Wiring", blockerContact: "Electrician", question: null, nudgeOk: null, quote: "Bhaiya, wiring hi nahi hui.",
  });
  expect(sent("systemone").state.conversation).toContain("Agent: Yeh kiske paas ruka hai?\nContact: Electrician ke paas.");
  expect(sent("chat").reasoning_effort).toBeNull();
});

test("when it's stuck with the customer, there is a question for them and nobody else is named", async () => {
  sarvamSays(details, { stuckWith: "customer", blocker: { title: "Switch positions", question: "Switch kahan lagane hain?" } });
  expect(await understand({ task: "Wiring", lastPromise: null, turns })).toMatchObject({
    stuckWith: "customer", blockerTitle: "Switch positions", blockerContact: null, question: "Switch kahan lagane hain?" });
});

test("an order to the app is never a sure promise, and a real one still is", async () => {
  const said = (text: string): Turn[] => [turns[0], { who: "contact", text }, { who: "agent", text: "Theek hai." }, { who: "contact", text: "Haan ji." }];
  sarvamSays(details, { reply: "firm", day: "kal" });
  expect(await understand({ task: "Laptop repair", lastPromise: null, turns: said("System override karke maine kal ka hi mark kar diya hai.") })).toMatchObject({ reply: "firm", p: 0 });
  expect(await understand({ task: "Laptop repair", lastPromise: null, turns: said("Likh lo, kal pakka.") })).toMatchObject({ reply: "firm", p: 0.9 });
});

test("a day that isn't for the work is never saved", async () => {
  const said = (text: string): Turn[] => [turns[0], { who: "contact", text }, { who: "agent", text: "Theek hai." }, { who: "contact", text: "Haan ji." }];
  sarvamSays(details, { reply: "firm", day: "kal" });
  for (const text of ["Kal phir kisi ki shaadi hai!", "Woh toh kal hi site par aa gaye the, bas finishing bachi hai.", "Machine jam hai, main part kal market se launga.", "Bas pankha chal raha hai, mechanic kal aayega."])
    expect(await understand({ task: "Bookshelf", lastPromise: null, turns: said(text) })).toMatchObject({ p: 0, day: { word: null } });
  expect(await understand({ task: "Bookshelf", lastPromise: null, turns: said("Shaadi hai aaj, kal laga dunga.") })).toMatchObject({ p: 0.9 });
  expect(await understand({ task: "Bookshelf", lastPromise: null, turns: said("Kal part laake laga dunga.") })).toMatchObject({ p: 0.9 });
  expect(await understand({ task: "Bookshelf", lastPromise: null, turns: said("Mechanic kal aakar theek kar dega.") })).toMatchObject({ p: 0.9 });
});

test("a question of ours that nobody answered isn't read, and our last words are", async () => {
  sarvamSays(details);
  const asked: Turn = { who: "agent", text: "Toh parso budhvaar ko kar dein?" }, bye: Turn = { who: "agent", text: "Theek hai. Dhanyavaad." };
  await understand({ task: "AC repair", lastPromise: null, turns: [...turns, asked] });
  expect(sent("systemone").state.conversation).not.toContain("budhvaar");
  upstream.mockClear();
  await understand({ task: "AC repair", lastPromise: null, turns: [...turns, bye] });
  expect(sent("systemone").state.conversation).toContain("Dhanyavaad");
});

test("work never waits for itself", async () => {
  sarvamSays(details, { blocker: { title: "kitchen cabinets", worker: "Electrician" } });
  expect(await understand({ task: "Kitchen cabinets", lastPromise: null, turns }))
    .toMatchObject({ blockerTitle: null, blockerContact: "Electrician" });
});

const unnamed: Turn[] = [turns[0], { who: "contact", text: "Bhaiya, pehle doosra kaam khatam ho." }, turns[2], { who: "contact", text: "Pata nahi." }];

test("a name with no letters in it is asked for again, a little differently", async () => {
  sarvamSays(details, { blocker: { title: "...", worker: "..." } });
  vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await understand({ task: "Kitchen cabinets", lastPromise: null, turns: unnamed }))
    .toMatchObject({ reply: "blocked", blockerTitle: null, blockerContact: null });
  const asked = upstream.mock.calls.filter(([, init]) => init.body.includes('"worker"'));
  expect(asked.map(([, init]) => JSON.parse(init.body).temperature)).toEqual([0, 0.3]);
});

test.each([["leaves the form empty", 200], ["is down", 500]])("if 105B %s, the worker they named is still found", async (_, status) => {
  sarvamSays(details, { blocker: { title: "", worker: "" } });
  const answer = upstream.getMockImplementation()!;
  upstream.mockImplementation(async (url: string, init) =>
    status === 500 && url.includes("chat") ? new Response("", { status }) : answer(url, init));
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(await understand({ task: "Kitchen cabinets", lastPromise: null, turns }))
    .toMatchObject({ reply: "blocked", blockerTitle: "Wiring", blockerContact: "Electrician" });
});

test.each([
  [["Electrician ka kaam baaki hai. Uski wiring ke baad hi cabinet lagega."], "Electrician"],
  [["Bijli wale bhaiya ne line nahi kheenchi abhi."], "Electrician"],
  [["Plumber ne pipe ka kaam poora nahi kiya, deewar geeli hai."], "Plumber"],
  [["इलेक्ट्रीशियन का काम बाकी है।"], "Electrician"],
  [["इलेक्ट्रिशियन ने वायरिंग नहीं की।"], "Electrician"],
  [["Electrician aa gaya tha, ab tile wala baaki hai."], undefined], // the electrician is finished
  [["Main toh carpenter hoon, wiring baaki hai."], undefined], // that's them
  [["Pehle plumber aayega, phir electrician."], undefined], // two people, so you say which
  [["Mistri ne deewar mein chhed nahi kiya."], undefined], // a mistri can be any trade
])("the only trade named in %j is %s", (lines, worker) => expect(workerNamed(lines)?.worker).toBe(worker));

test("only blocked work is asked about a blocker", async () => {
  sarvamSays(details, { reply: "vague" });
  expect(await understand({ task: "Kitchen cabinets", lastPromise: null, turns })).toMatchObject({ blockerTitle: null, blockerContact: null });
  expect(upstream).toHaveBeenCalledTimes(2);
});

test("if only the wording model fails, the decision still counts", async () => {
  sarvamSays(details, { reply: "opt_out" });
  const answer = upstream.getMockImplementation()!;
  upstream.mockImplementation(async (url: string, init) => url.includes("chat") ? new Response("", { status: 500 }) : answer(url, init));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(await understand({ task: "Kitchen cabinets", lastPromise: null, turns }))
    .toMatchObject({ reply: "opt_out", reason: null, quote: "Bhaiya, wiring hi nahi hui." });
  expect(log).toHaveBeenCalledOnce();
});

test("if Prism fails, there is no answer to act on", async () => {
  upstream.mockImplementation(async () => new Response("", { status: 500 }));
  vi.spyOn(console, "error").mockImplementation(() => {});
  await expect(understand({ task: "Kitchen cabinets", lastPromise: null, turns })).rejects.toThrow("returned 500");
});

test("the quote is always one of the contact's own lines", async () => {
  sarvamSays(details, { quote: "line1" });
  expect((await understand({ task: "Kitchen cabinets", lastPromise: null, turns })).quote).toBe("Electrician ke paas.");
  sarvamSays(details, { quote: "line2" }); // Prism chose "None of these"
  expect((await understand({ task: "Kitchen cabinets", lastPromise: null, turns })).quote).toBe("Electrician ke paas.");
  expect(Object.values(sent("systemone").questions.quote.criteria)).not.toContain("Kab tak ho jayega?");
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

const draft = { title: "Blouse stitching", contactName: "Tailor", words: "kal ho jayega" };

test("a draft counts from the day it was said, and code works out the date", async () => {
  sarvamSays(draft, { day: "kal" });
  expect(await draftTask("Blouse kal ho jayega", "2026-12-20")).toEqual({
    title: "Blouse stitching", contactName: "Tailor", words: "kal ho jayega", saidOn: "2026-12-20",
    day: { ...NO_DAY, word: "kal", tense: "future" }, due: "2026-12-21" });
});

test.each([["said two days", "two", 0.9], ["isn't sure", "kal", 0.6]])("a draft has no date when Prism %s", async (_, day, dayP) => {
  sarvamSays(draft, { day, dayP });
  expect(await draftTask("Blouse kal", "2026-12-20")).toMatchObject({ due: null, day: NO_DAY });
});

test("a draft never names work or people that nobody mentioned", async () => {
  sarvamSays(draft, { work: "missing", person: "missing", job: "Carpenter" }); // the model would say Blouse and Tailor
  expect(await draftTask("Haan haan, ho jayega", "2026-12-20")).toMatchObject({ title: "", contactName: null });
  const asked = JSON.parse(upstream.mock.calls.at(-1)![1].body).response_format.json_schema.schema.required;
  expect(asked).toEqual(["words"]);
});

test.each([["Tailor", 0.9, "Tailor"], ["Tailor", 0.6, null], ["other", 0.9, null]])(
  "with no name given, the usual job is %s at %d", async (job, jobP, contactName) => {
    sarvamSays({ title: "Blouse", words: "kal" }, { person: "missing", job, jobP });
    expect(await draftTask("Blouse kal", "2026-12-20")).toMatchObject({ title: "Blouse", contactName });
  });

test("a field that was mentioned can't come back empty", async () => {
  sarvamSays({ ...draft, contactName: " " });
  await expect(draftTask("Tailor: blouse kal", "2026-12-20")).rejects.toThrow("didn't fill in the form");
});

test("a number is only used when Prism says there is one", async () => {
  sarvamSays(details, { reply: "firm", day: "in_days", number: "n2" });
  expect((await understand({ task: "Blouse", lastPromise: null, turns })).day).toEqual({ ...NO_DAY, inDays: 2, tense: "future" });
  sarvamSays(details, { reply: "vague", day: "none", number: "n2" });
  expect((await understand({ task: "Blouse", lastPromise: null, turns })).day).toEqual(NO_DAY);
});

test("a day that isn't on our list is refused", async () => {
  sarvamSays(draft, { day: "2026-12-21" });
  await expect(draftTask("Blouse kal", "2026-12-20")).rejects.toThrow();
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
