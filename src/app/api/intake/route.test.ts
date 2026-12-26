import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { startStory } from "@/db/session";
import { POST } from "./route";

let cookie: string;
const send = (fields: Record<string, string | Blob>, from = cookie) => {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return POST(new NextRequest("http://localhost/api/intake", { method: "POST", headers: { cookie: from }, body }));
};
const text = "Blouse kal pakka de dunga";

beforeEach(async () => {
  cookie = `kal_pakka=${await startStory()}`; // today is Mon Dec 28 in the story
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("typed words become a draft, counted from the day they were said", async () => {
  expect(await (await send({ text, saidOn: "2026-12-28" })).json())
    .toMatchObject({ title: "Blouse stitching", contactName: "Tailor", words: text, due: "2026-12-29" });
  expect(await (await send({ text, saidOn: "2026-12-20" })).json()).toMatchObject({ due: "2026-12-21" });
});

test("a voice note becomes a draft", async () => {
  const res = await send({ audio: new File(["sound"], "note.ogg"), saidOn: "2026-12-28" });
  expect(await res.json()).toMatchObject({ title: "Kitchen cabinets", due: "2026-12-30" });
});

test.each([
  ["nothing at all", { saidOn: "2026-12-28" }, 400],
  ["no day", { text }, 400],
  ["a day in the future", { text, saidOn: "2026-12-29" }, 400],
  ["an essay", { text: "a".repeat(1001), saidOn: "2026-12-28" }, 400],
  ["an empty recording", { audio: new File([], "a.wav"), saidOn: "2026-12-28" }, 400],
  ["a huge recording", { audio: new File([new Uint8Array(4_000_001)], "a.wav"), saidOn: "2026-12-28" }, 413],
])("refuses %s with a readable sentence", async (_, fields, status) => {
  const res = await send(fields as Record<string, string | Blob>);
  expect(res.status).toBe(status);
  expect((await res.json()).error).toMatch(/\.$/);
});

test("a stranger without a session can't spend our credits", async () => {
  expect((await send({ text, saidOn: "2026-12-28" }, "")).status).toBe(401);
});

test("when Sarvam fails, the visitor is told what to do next", async () => {
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "secret-key");
  vi.stubGlobal("fetch", vi.fn(async () => new Response("secret-key", { status: 400 })));
  const res = await send({ audio: new File(["sound"], "a.ogg"), saidOn: "2026-12-28" });
  expect(res.status).toBe(502);
  expect((await res.json()).error).toMatch(/type it instead/);
});

test("intake rejects an unknown locale or a mislabeled recording before any paid work", async () => {
  const net = vi.fn();
  vi.stubGlobal("fetch", net);
  vi.stubEnv("SARVAM_FAKE", "0");
  expect((await send({ language: "random", saidOn: "2026-12-28", text })).status).toBe(400);
  expect((await send({ language: "or-IN", saidOn: "2026-12-28", audio: new File(["%PDF-1"], "bad.wav") })).status).toBe(400);
  expect(net).not.toHaveBeenCalled();
});

test("a localized sample retains the original words without inventing a translation", async () => {
  const original = "  କାମ  ";
  expect(await (await send({ language: "or-IN", saidOn: "2026-12-28", text: original })).json())
    .toMatchObject({ localizedEvidence: { originalText: original, originalLocale: "or", translationState: "none" } });
});
