// What we send to Sarvam and what we do with odd answers. The network is replaced, so these say nothing about how
// good Sarvam is. The shapes come from its API reference.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDub, dubFiles, dubStatus, toVtt } from "@/voice/dubbing";
import { findMoment } from "@/voice/clip";
import { speak } from "@/voice/tts";
import { check, dictate } from "./dictate";
import { plainText, readExtract, readParse, startParse } from "./document";
import { embed } from "./embed";
import { fromQuotation, toFound } from "./multi-draft";
import { Plan } from "./teammate";
import { NO_DAY } from "./day";
import { ask, ProviderError, safeUrl, send } from "./provider";
import { detect, lost, translate, translateExactly } from "./translate";
import { upload, fileType } from "./upload";
import { translationStatus } from "./translate-document";
import { readPlan, turnStatus } from "./teammate";

const json = (body: unknown, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const net = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const sent = (i = 0) => ({ url: net.mock.calls[i][0], init: net.mock.calls[i][1], headers: net.mock.calls[i][1].headers as Record<string, string> });

beforeEach(() => {
  net.mockReset();
  vi.stubGlobal("fetch", net);
  for (const [k, v] of Object.entries({ SARVAM_FAKE: "0", SARVAM_API_KEY: "secret-key", SARVAM_AGENT_KEY: "agent-key", SARVAM_TEAMMATE_ID: "t" })) vi.stubEnv(k, v);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("every request", () => {
  it("never repeats work that may have been paid for", async () => {
    net.mockRejectedValue(new TypeError("reset"));
    await expect(send("dubbing", "https://x.example/a", { body: {} })).rejects.toMatchObject({ code: "down" });
    expect(net).toHaveBeenCalledTimes(1);
    net.mockReset().mockResolvedValue(json({}, 502));
    await expect(send("dubbing", "https://x.example/a", { body: {} })).rejects.toMatchObject({ code: "down" });
    expect(net).toHaveBeenCalledTimes(1);
  });
  it("waits as long as Sarvam asks when it's busy", async () => {
    vi.useFakeTimers();
    net.mockResolvedValueOnce(json({}, 429, { "retry-after": "2" })).mockResolvedValueOnce(json({ ok: 1 }));
    const got = send("x", "https://x.example/a", { body: {} });
    await vi.advanceTimersByTimeAsync(1900);
    expect(net).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(200);
    expect((await got).status).toBe(200);
    vi.useRealTimers();
  });
  it.each([[401, "denied"], [402, "no_credits"], [404, "not_found"], [409, "conflict"], [422, "bad_request"]])("names a %i", async (status, code) => {
    net.mockResolvedValue(json({ error: "private words" }, status));
    const err: ProviderError = await send("x", "https://x.example/a").catch((e) => e);
    expect(err.code).toBe(code);
    expect(err.message).not.toContain("private words");
  });
  it("never follows a redirect with our key on it", async () => {
    const sent = vi.fn<typeof fetch>(async () => new Response(null, { status: 307, headers: { location: "https://example.com" } }));
    vi.stubGlobal("fetch", sent);
    await expect(send("translate", "https://api.sarvam.ai/x", { headers: { "api-subscription-key": "k" } })).rejects.toThrow("307");
    expect(sent.mock.calls[0][1]?.redirect).toBe("manual");
  });
  it("refuses an answer with the wrong shape", async () => {
    net.mockResolvedValue(json({ audios: [] }));
    await expect(speak("Hello", "en-IN")).rejects.toMatchObject({ code: "malformed" });
    net.mockResolvedValue(new Response("<html>"));
    await expect(ask("x", "https://x.example", (await import("zod")).z.object({}))).rejects.toMatchObject({ code: "malformed" });
  });
  it.each(["http://a.example/x", "https://localhost/x", "https://127.0.0.1/x", "https://169.254.169.254/x", "https://[::1]/x", "file:///etc/passwd", "nonsense"])(
    "won't fetch %s", (address) => expect(() => safeUrl(address, "x")).toThrow(ProviderError));
  it("never sends our key to an upload address", async () => {
    net.mockResolvedValue(new Response(null, { status: 201 }));
    await upload("x", "https://acct.blob.core.windows.net/a?sig=1", new Uint8Array(3), "audio/wav");
    expect(JSON.stringify(sent().headers)).not.toContain("secret-key");
    expect(sent().headers["x-ms-blob-type"]).toBe("BlockBlob");
  });
});

describe("documents", () => {
  it("sends our own job ID, so a retry isn't charged twice", async () => {
    net.mockResolvedValue(json({ job_id: "j" }));
    await startParse(new File(["x"], "a.pdf"), "our-id", "od-IN", "handwritten");
    expect(sent().headers["Idempotency-Key"]).toBe("our-id");
    expect((sent().init.body as FormData).get("language")).toBe("or-IN");
  });
  it("keeps the reading order, turns tables into lines and drops a bad box", async () => {
    net.mockResolvedValue(json({ type: "digitise", documents: [{ pages: [{ page_num: 2, blocks: [
      { text: "second", reading_order: 2, bbox_norm: [0.1, 0.1, 0.5, 0.2] },
      { text: "<table><tr><td>Sofa</td> <td>5 Jan</td></tr></table>", reading_order: 1, bbox_norm: [0, 0, 9, 9] },
    ] }] }] }));
    expect(await readParse("j")).toEqual([
      { text: "Sofa | 5 Jan", page: 2, box: null }, { text: "second", page: 2, box: [0.1, 0.1, 0.5, 0.2] },
    ]);
  });
  it("never keeps a script from a page", () => expect(plainText('<img src=x onerror="a()">Hi<script>b()</script>').join()).not.toContain("<"));
  it("reads a quotation, and a condition keeps the day empty", async () => {
    net.mockResolvedValueOnce(json({
      type: "extract", result: { seller: "Sri Wood", issued_on: "20/12/2026", items: [{ work: "Wardrobe", when: "5 January 2027", condition: "after painting" }] },
      annotations: { items: [{ when: { confidence: 0.4, sources: [{ page_num: 1, bbox_norm: [0, 0, 1, 1] }] } }] },
    })).mockResolvedValue(json({}, 422));
    const q = await readExtract("j");
    vi.stubEnv("SARVAM_FAKE", "1");
    const [found] = await fromQuotation(q, null, "2026-12-26");
    expect(found).toMatchObject({ kind: "estimate", draft: { due: null, contactName: "Sri Wood", saidOn: "2026-12-20" }, evidence: [{ page: 1, exact: false }] });
    expect(found.warnings.join()).toContain("wasn't sure");
  });
});

describe("dates from many lines", () => {
  const line = (quote: string) => ({ quote, exact: true, title: "Sofa", who: "Shop", day: NO_DAY, warnings: [], line: { text: quote, page: 1, box: null } });
  it.each([
    ["firm", "Delivery on 05/01/2027", null], ["firm", "Delivery on 15/01/2027", "2027-01-15"], ["firm", "Delivery expected 05/01/2027", null],
    ["request", "Please finish by 05/01/2027", null], ["firm", "05/01/2027 or 08/01/2027", null], ["unclear", "05/01/2027", null],
  ] as const)("%s: %s gives %s", (kind, quote, due) => expect(toFound({ ...line(quote), kind }, "2026-12-26", "2026-12-26").draft.due).toBe(due));
  it.each([
    ["firm", "Painting 4 March tak pakka", "2027-03-04"], ["estimate", "Painting 4 March tak pakka", null], ["firm", "Shayad 4 March tak", null], ["firm", "Kal ya budhvaar, 4 March", null],
  ] as const)("%s: a month without a year: %s gives %s", (kind, quote, due) =>
    expect(toFound({ ...line(quote), kind, date: "2027-03-04" }, "2026-12-26", "2026-12-26").draft.due).toBe(due));
  it("doesn't take a time for the work, or the person asking for the worker", () => {
    const raw = { exact: true, day: NO_DAY, line: { text: "", page: null, box: null }, warnings: [] };
    expect(toFound({ ...raw, quote: "Shayad agle hafte dekhte hain", title: "Shayad agle hafte", who: "Painter", kind: "unclear" }, null, "2026-12-26").draft)
      .toMatchObject({ title: "", contactName: "Painter" });
    expect(toFound({ ...raw, quote: "Shoe rack | Pakka 2 January 2027", title: "Shoe rack", who: "Pakka", kind: "firm" }, null, "2026-12-26").draft).toMatchObject({ contactName: null, due: "2027-01-02" });
    expect(toFound({ ...raw, quote: "Notice", title: "", who: null, kind: "firm" }, "2026-12-26", "2026-12-26")).toMatchObject({ kind: "unclear", draft: { due: null } });
    expect(toFound({ ...raw, quote: "Riya: Kitchen kab tak?", title: "Kitchen", who: "Riya", kind: "request" }, null, "2026-12-26").draft.contactName).toBeNull();
  });
  it("leaves no table marks at the ends of a line", () => expect(plainText("| Shoe rack | Pakka |")).toEqual(["Shoe rack | Pakka"]));
  it("won't work out “kal” when nobody knows when it was written", () => {
    const found = toFound({ ...line("Kal aa jayega"), kind: "firm", day: { ...NO_DAY, word: "kal", tense: "future" } }, null, "2026-12-26");
    expect(found).toMatchObject({ saidOnKnown: false, draft: { due: null } });
  });
});

describe("languages", () => {
  it("uses the right Odia code for translation, and says which language it came from", async () => {
    net.mockResolvedValue(json({ translated_text: "ଦୁଇ" }));
    await translate("do", "hi-IN", "od-IN");
    expect(JSON.parse(sent().init.body as string)).toMatchObject({ target_language_code: "od-IN", source_language_code: "hi-IN", model: "mayura:v1" });
  });
  it.each([
    ["Sink wala mat badalna", "ಸಿಂಕ್ ಬದಲಿಸಿ", 1], ["Sink wala mat badalna", "ಸಿಂಕ್ ಬದಲಿಸಬೇಡಿ, ಬೇಡ", 0], ["2 switch", "3 ಸ್ವಿಚ್", 1], ["2 switch", "೨ ಸ್ವಿಚ್", 0],
  ])("checks %s against %s", (a, b, n) => expect(lost(a, b)).toHaveLength(n));
  it.each([ // what Mayura really answered on 26 December 2026
    "Sink பக்கத்துல 2 வைக்காதீங்க.", "Sink దగ్గర 2 పెట్టకండి.", "Sink-जवळ 2 ठेऊ नका.", "Sink-ന്റെ അടുത്ത് 2 വയ്ക്കരുത്.", "Sink ಹತ್ರ 2 ಹಾಕಬೇಡಿ.", "ಸಿಂಕ್ ಬಳಿ 2 ಅಲ್ಲ.",
  ])("sees the no in %s", (to) => expect(lost("Don't put 2 near the sink.", to)).toEqual([]));
  it.each(["Sink பக்கத்துல 2 வைங்க.", "Sink దగ్గర 2 పెట్టండి.", "Sink-जवळ 2 ठेवा."])("sees that the no is gone in %s", (to) =>
    expect(lost("Don't put 2 near the sink.", to)).toHaveLength(1));
  it.each([ // what Sarvam really answered on 26 December 2026. The Bengali "নয়" ends in a letter that can be typed in two ways.
    "Two switches near the fridge, none near the sink.", "The paint hasn’t come yet.", "सिंक के पास स्विच न लगाएँ।", "ফ্রিজের কাছে দুটো সুইচ, সিঙ্কের কাছে ন\u09df।", "ফ্রিজের কাছে দুটো সুইচ, সিঙ্কের কাছে ন\u09af\u09bc।", "Fridge பக்கத்துல ரெண்டு switches, sink பக்கத்துல ஒண்ணு இல்ல.",
  ])("sees the no in %s", (to) => expect(lost("Fridge ke paas do switch, sink ke paas nahi.", to)).toEqual([]));
  it.each([
    ["फ्रिज के पास दो स्विच, सिंक के पास नहीं।", 0], ["फ्रिज के पास दो स्विच, सिंक के पास।", 1],
  ])("looks for the no in the way back, because it can't know the word in Nepali: %s", async (back, warnings) => {
    net.mockImplementation(async (url, init) => json(String(url).endsWith("text-lid") ? { language_code: "hi-IN" }
      : String(url).endsWith("transliterate") ? { transliterated_text: "फ्रिज के पास दो स्विच, सिंक के पास नहीं" }
        : { translated_text: JSON.parse(init.body as string).target_language_code === "hi-IN" ? back : "फ्रिज नजिक दुईवटा स्विचहरू, सिङ्क नजिक होइन।" }));
    expect((await translateExactly("Fridge ke paas do switch, sink ke paas nahi", "ne-IN")).warnings).toHaveLength(warnings);
  });
  it("doesn't take a letter inside a word for a no", () => expect(lost("sink ke paas mat lagana", "सिंक के पास नल नया लगाना")).toHaveLength(1));
  it("passes on an instruction in its own letters, with the literal model, and turns it back", async () => {
    net.mockImplementation(async (url) => json(String(url).endsWith("text-lid") ? { language_code: "hi-IN" }
      : String(url).endsWith("transliterate") ? { transliterated_text: "सिंक के पास मत लगाना" } : { translated_text: "ಸಿಂಕ್ ಬಳಿ ಬೇಡ" }));
    const got = await translateExactly("Sink ke paas mat lagana", "kn-IN");
    expect(got).toMatchObject({ text: "ಸಿಂಕ್ ಬಳಿ ಬೇಡ", back: "ಸಿಂಕ್ ಬಳಿ ಬೇಡ", warnings: [] });
    const asked = net.mock.calls.filter(([url]) => String(url).endsWith("/translate")).map(([, init]) => JSON.parse(init!.body as string));
    expect(asked[0]).toMatchObject({ input: "सिंक के पास मत लगाना", model: "sarvam-translate:v1", source_language_code: "hi-IN", target_language_code: "kn-IN" });
    expect(asked[1]).toMatchObject({ source_language_code: "kn-IN", target_language_code: "hi-IN" });
  });
  it("knows a language by its letters without paying", async () => {
    expect(await detect("ನಾಳೆ ಬರುತ್ತೇನೆ")).toBe("kn-IN");
    expect(net).not.toHaveBeenCalled();
  });
  it("doesn't guess from two words", async () => expect(await detect("ok bhai")).toBeNull());
});

describe("speech", () => {
  it("asks for MP3 in a voice made for the language", async () => {
    const mp3 = Buffer.concat([Buffer.from("ID3"), Buffer.alloc(600)]).toString("base64");
    net.mockResolvedValue(json({ audios: [mp3] }));
    expect(await speak("ನಮಸ್ಕಾರ", "kn-IN")).toMatchObject({ mime: "audio/mpeg", sample: false });
    expect(JSON.parse(sent().init.body as string)).toMatchObject({ model: "bulbul:v4-flash", speaker: "chaitra_kn_conversation" });
  });
  it("uses Dictate's own code for Odia, and warns about a lost maybe or not", async () => {
    net.mockResolvedValue(json({ transcript: "shayad kal, sink mat chhuna", text: "Kal aaiye. Sink badaliye.", language_code: "or-IN", degraded: null }));
    const got = await dictate(new Blob(["x"]), { question: "Kab?", words: ["Sink"], language: "od-IN" });
    expect((sent().init.body as FormData).get("language_code")).toBe("or-IN");
    expect(got.language).toBe("od-IN");
    expect(got.warnings).toHaveLength(2);
    expect(check("do switch", "do switch")).toEqual([]);
  });
  it("finds the quote's moment, or says nothing", () => {
    const words = "haan ji cabinet budhvaar tak pakka lag jayega theek hai".split(" ").map((text, i) => ({ text, start: i, end: i + 0.9 }));
    expect(findMoment("Cabinet budhvaar tak pakka", words)).toEqual({ start: 2, end: 5.9 });
    expect(findMoment("Paint shukravaar ko hoga", words)).toBeNull();
  });
});

describe("dubbing", () => {
  it("never copies a voice, and stops before upload if Sarvam would", async () => {
    net.mockResolvedValue(json({ data: { job_id: "d", upload_url: "https://u.example", voice_cloning: true } }));
    await expect(createDub("hi-IN", "od-IN")).rejects.toMatchObject({ code: "malformed" });
    expect(JSON.parse(sent().init.body as string)).toMatchObject({ voice_cloning: false, num_speakers: 1, target_langs: ["or-IN"] });
    expect(net).toHaveBeenCalledTimes(1);
  });
  it("tells the finished from the unfinished", async () => {
    net.mockResolvedValueOnce(json({ data: { status: "partial_failure" } })).mockResolvedValueOnce(json({ data: { exports: [
      { export_type: "video", target_language: "kn-IN", status: "completed", download_url: "https://d.example/v" },
      { export_type: "video", target_language: "kn-IN", status: "completed", is_stale: true, download_url: "https://d.example/old" },
      { export_type: "srt", target_language: "kn-IN", status: "failed" },
    ] } }));
    expect((await dubStatus("d")).state).toBe("ready");
    expect((await dubFiles("d", "kn-IN")).map((f) => [f.type, f.state])).toEqual([["video", "ready"], ["subtitles", "failed"]]);
  });
  it("makes safe subtitles", () => expect(toVtt("1\r\n00:00:01,000 --> 00:00:02,500\r\n<b>Hi</b>")).toBe("WEBVTT\n\n1\n00:00:01.000 --> 00:00:02.500\nHi\n"));
});

it("a translation is ready only when our own language is", async () => {
  net.mockResolvedValue(json({ job_state: "PartiallyCompleted", translations: [{ target_language_code: "or-IN", state: "Failed" }] }));
  expect(await translationStatus("j", "od-IN")).toBe("failed");
});

describe("embeddings", () => {
  const unit = Array.from({ length: 768 }, (_, i) => (i === 0 ? 1 : 0));
  it("matches vectors by index, not by order", async () => {
    const second = [...unit].reverse();
    net.mockResolvedValue(json({ data: [{ index: 1, embedding: second }, { index: 0, embedding: unit }] }));
    expect((await embed(["a", "b"], "store"))[0]).toEqual(unit);
  });
  it("refuses a missing or broken vector", async () => {
    net.mockResolvedValue(json({ data: [{ index: 0, embedding: unit.map(() => 0) }] }));
    await expect(embed(["a"], "find")).rejects.toMatchObject({ code: "malformed" });
  });
});

describe("the teammate", () => {
  it("skips a request for something we don't know", async () => {
    net.mockResolvedValue(json({ status: "requires_action", requiredActions: [{ type: "approval" }, { type: "function_call", requestId: "r", toolCallId: "c", name: "read_today_snapshot", arguments: {} }] }));
    expect((await turnStatus("t", "r")).calls).toHaveLength(1);
    expect(sent().headers.Authorization).toBe("Bearer agent-key");
  });
  it("refuses a plan with the wrong shape", async () => {
    net.mockResolvedValue(json({ structuredOutput: { asOf: "2026-12-26", topActions: "call everyone" } }));
    await expect(readPlan("t", "r")).rejects.toMatchObject({ code: "malformed" });
  });
});

it("goes by what a file is, not what it says it is", () => {
  const b = (s: string) => new TextEncoder().encode(s);
  expect(fileType(b("%PDF-1.7"))).toBe("application/pdf");
  expect(fileType(b("<svg onload=x>"))).toBeNull();
  expect(fileType(b("<!doctype html>"))).toBeNull();
});

it("cuts a long note from the teammate, but keeps its plan", () => {
  const plan = Plan.parse({ asOf: "2026-12-26", topActions: [], drafts: [], questions: ["Which day?"], limitations: ["x".repeat(400)] });
  expect(plan.questions).toEqual(["Which day?"]);
  expect(plan.limitations[0]).toHaveLength(300);
});
