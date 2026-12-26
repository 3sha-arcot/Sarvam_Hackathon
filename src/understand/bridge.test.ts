import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { LOCALES } from "../contracts/locales.ts";
import { legacyTag, toLang } from "../core/languages.ts";
import { conflicts } from "./bridge.ts";
import { NO_DAY } from "./day.ts";
import { transcribe } from "./transcribe.ts";
import { inRoman, translate, translateText } from "./translate.ts";
import { understand } from "./understand.ts";

const send = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubGlobal("fetch", send.mockReset());
  vi.stubEnv("SARVAM_API_KEY", "fake-key");
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

test.each(LOCALES)("%s sends the correct original-language Saaras request", async (id) => {
  const language = toLang(legacyTag(id))!;
  expect(language).toBeTruthy();
  send.mockResolvedValueOnce(Response.json({ transcript: "sample", language_code: language }));
  expect(await transcribe(new Blob(["OggS"]), { language, ownLetters: true })).toEqual({
    detectedLanguage: language, text: "sample", words: [],
  });
  const sent = send.mock.calls[0][1]!.body as FormData;
  expect(sent.get("language_code")).toBe(legacyTag(id));
  expect(sent.get("mode")).toBe("transcribe");
});

test("Saaras uses unknown for detection, and only reports supplied confidence", async () => {
  send.mockResolvedValueOnce(Response.json({ transcript: "sample", language_code: "or-IN", language_probability: 0.89 }));
  expect(await transcribe(new Blob(["OggS"]), { language: "auto", ownLetters: true }))
    .toMatchObject({ detectedLanguage: "od-IN", confidence: 0.89 });
  expect((send.mock.calls[0][1]!.body as FormData).get("language_code")).toBe("unknown");
});

test("two formal English legs keep provenance and warn on changed numbers", async () => {
  send.mockResolvedValueOnce(Response.json({ translated_text: "2 units", request_id: "leg-a" }))
    .mockResolvedValueOnce(Response.json({ translated_text: "3 units", request_id: "leg-b" }));
  const result = await translate("2 items", "ur-IN", "ne-IN");
  expect(result.warnings).toHaveLength(1);
  expect(result.legs).toMatchObject([
    { from: "ur-IN", to: "en-IN", model: "sarvam-translate:v1", requestId: "leg-a" },
    { from: "en-IN", to: "ne-IN", model: "sarvam-translate:v1", requestId: "leg-b" },
  ]);
  for (const [, init] of send.mock.calls) expect(JSON.parse(String(init!.body))).toMatchObject({ mode: "formal" });
});

test.each([402, 403, 429])("second leg failure %i never returns the pivot as success", async (status) => {
  send.mockResolvedValueOnce(Response.json({ translated_text: "delivery" }))
    .mockResolvedValueOnce(new Response("", { status, headers: { "Retry-After": "90" } }));
  expect(await translateText({ text: "سامان", from: "ur", to: "ne" })).toEqual({ ok: false, reason: "unavailable" });
  expect(send).toHaveBeenCalledTimes(2);
});

test.each([{}, { translated_text: "  " }, { translated_text: "test", target_language_code: "hi-IN" }])(
  "rejects invalid translation %#", async (body) => {
    send.mockResolvedValueOnce(Response.json(body));
    await expect(translate("سامان", "ur-IN", "en-IN")).rejects.toMatchObject({ code: "malformed" });
  });

test("unsupported romanization and samples never reach the network", async () => {
  await expect(inRoman("سامان", "ur-IN")).rejects.toMatchObject({ code: "bad_request" });
  vi.stubEnv("SARVAM_FAKE", "1");
  expect(await translate("سامان", "ur-IN", "en-IN")).toMatchObject({ sample: true });
  expect(send).not.toHaveBeenCalled();
});

const input = { task: "Wiring", lastPromise: null, turns: [{ who: "contact", text: "بس کریں" }] } as const;
test("a translated stop wins immediately, with the original line", async () => {
  send.mockResolvedValueOnce(Response.json({ translated_text: "Do not call again." }));
  expect(await understand({ ...input, language: "ur-IN", turns: [...input.turns] }))
    .toMatchObject({ reply: "opt_out", quote: input.turns[0].text });
  expect(send).toHaveBeenCalledTimes(1);
});

test("a failed bridge requires confirmation and has no due date", async () => {
  send.mockRejectedValueOnce(new DOMException("timed out", "TimeoutError"));
  expect(await understand({ ...input, language: "ur-IN", turns: [...input.turns] }))
    .toMatchObject({ p: 0, quote: input.turns[0].text, day: NO_DAY });
  expect(send).toHaveBeenCalledTimes(1);
});

test("a changed weekday or conditional promise is never a reliable deadline", () => {
  const day = { ...NO_DAY, word: "budhvaar", tense: "future" } as const;
  expect(conflicts("Wednesday", "Thursday", day)).toBe(true);
  expect(conflicts("Wednesday", "Wednesday if approved", day)).toBe(true);
  expect(conflicts("02/03/2027", "Wednesday", day)).toBe(true);
  expect(conflicts("Wednesday", "Wednesday", day)).toBe(false);
});
