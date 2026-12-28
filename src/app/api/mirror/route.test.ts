import { afterEach, expect, test, vi } from "vitest";
import { visitor } from "@/db/testing";
import { CONSENT } from "@/core/mirror";
import { writeWav } from "@/understand/wav";
import { GET, POST } from "./route";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const clip = (loud = 300) => writeWav({ rate: 16000, samples: new Int16Array(8000).fill(loud) });
function body(fields: Record<string, string | Blob>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
}
const sample = () => { vi.stubEnv("SARVAM_FAKE", "1"); vi.stubGlobal("fetch", vi.fn()); };

test("a typed call dodges, tells the truth when asked why, and takes a step with a time, changing nothing", async () => {
  sample();
  const me = await visitor();
  const before = await me.now();
  const say = async (fields: Record<string, string>) => (await me.call(POST, { body: body({ step: "say", ...fields }) })).json();
  expect(await (await me.call(POST, { body: body({ step: "open" }) })).json()).toMatchObject({ line: expect.stringContaining("कल बताते हैं") });
  expect(await say({ text: "kab karoge yaar" })).toMatchObject({ beat: "dodge", asks: 1, told: false, over: false });
  expect(await say({ text: "kyun ruka hua hai?", asks: "1", reason: "look" })).toMatchObject({ beat: "truth", told: true, line: expect.stringContaining("देखनी") });
  expect(await say({ text: "aaj raat 9 baje dekh lo", asks: "2", told: "true" })).toMatchObject({ beat: "yes", asks: 3, over: true });
  expect(await me.now()).toEqual(before);
  expect(fetch).not.toHaveBeenCalled();
});

test("a voice is only used with the permission given for that very clip", async () => {
  sample();
  const me = await visitor(), other = await visitor();
  const open = (who: typeof me, fields: Record<string, string | Blob>) => who.call(POST, { body: body({ step: "open", ...fields }) });
  expect((await open(me, { ref: clip() })).status).toBe(403);
  const { token } = await (await me.call(POST, { body: body({ step: "consent", ref: clip() }) })).json();
  expect((await open(me, { ref: clip(), token })).status).toBe(200);
  expect((await open(me, { ref: clip(999), token })).status).toBe(403);
  expect((await open(other, { ref: clip(), token })).status).toBe(403);
});

test("with real calls, a clip without the sentence gets no permission", async () => {
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "test");
  const net = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ transcript: "आज मौसम अच्छा है" }))
    .mockResolvedValueOnce(Response.json({ transcript: CONSENT.hindi }));
  vi.stubGlobal("fetch", net);
  const me = await visitor();
  const ask = () => me.call(POST, { body: body({ step: "consent", ref: clip() }) });
  expect((await ask()).status).toBe(422);
  expect((await ask()).status).toBe(200);
});

test("the switch turns it off and nothing is sent", async () => {
  vi.stubEnv("SARVAM_OFF", "mirror");
  const net = vi.fn();
  vi.stubGlobal("fetch", net);
  const me = await visitor();
  expect(await (await me.call(GET as never)).json()).toMatchObject({ on: false });
  expect((await me.call(POST, { body: body({ step: "open" }) })).status).toBe(503);
  expect(net).not.toHaveBeenCalled();
});

test("another site can't use it, and a long clip is refused", async () => {
  sample();
  const me = await visitor();
  expect((await me.call(POST, { body: body({ step: "open" }), headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
  const long = writeWav({ rate: 16000, samples: new Int16Array(16000 * 16).fill(300) });
  expect((await me.call(POST, { body: body({ step: "consent", ref: long }) })).status).toBe(400);
});
