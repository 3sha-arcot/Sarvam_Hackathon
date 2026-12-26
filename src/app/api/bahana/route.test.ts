import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { startStory } from "@/db/session";
import { clearMemoryBahana, getMemoryBahana } from "@/understand/bahana-store";
import { POST } from "./route";

let cookie: string;

const sendJson = (body: unknown, from = cookie, contentType = "application/json") =>
  POST(
    new NextRequest("http://localhost/api/bahana", {
      method: "POST",
      headers: { cookie: from, "content-type": contentType },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

beforeEach(async () => {
  clearMemoryBahana();
  cookie = `kal_pakka=${await startStory()}`;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("saves an excuse as text when consent is true", async () => {
  const res = await sendJson({ words: "  Kapda nahi aaya bhaiya  ", label: "blocked", consent: true });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(getMemoryBahana()).toEqual([{ words: "Kapda nahi aaya bhaiya", label: "blocked", consent: true }]);
});

test("allows a null label when excuse type is unclear", async () => {
  const res = await sendJson({ words: "Dekhte hain ji", label: null, consent: true });
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
  expect(getMemoryBahana()).toEqual([{ words: "Dekhte hain ji", label: null, consent: true }]);
});

test("refuses to save when consent is false and stores nothing", async () => {
  const res = await sendJson({ words: "Kal pakka", label: "vague", consent: false });
  expect(res.status).toBe(400);
  expect((await res.json()).error).toMatch(/\.$/);
  expect(getMemoryBahana()).toEqual([]);
});

test("refuses audio or extra unexpected fields", async () => {
  const res = await sendJson({ words: "Kal pakka", label: "vague", consent: true, audio: "data:audio/wav;base64,AA==" });
  expect(res.status).toBe(400);
  expect(getMemoryBahana()).toEqual([]);
});

test("refuses non-JSON uploads such as multipart audio", async () => {
  const form = new FormData();
  form.set("audio", new File(["sound"], "excuse.ogg"));
  const res = await POST(
    new NextRequest("http://localhost/api/bahana", {
      method: "POST",
      headers: { cookie },
      body: form,
    }),
  );
  expect(res.status).toBe(415);
  expect((await res.json()).error).toMatch(/text\.$/);
  expect(getMemoryBahana()).toEqual([]);
});

test("refuses empty words, too-long words, and unknown labels", async () => {
  expect((await sendJson({ words: "   ", label: "vague", consent: true })).status).toBe(400);
  expect((await sendJson({ words: "a".repeat(501), label: "vague", consent: true })).status).toBe(400);
  expect((await sendJson({ words: "Kal pakka", label: "not_a_label", consent: true })).status).toBe(400);
  expect(getMemoryBahana()).toEqual([]);
});

test("requires a valid session cookie", async () => {
  const res = await sendJson({ words: "Kal pakka", label: "vague", consent: true }, "");
  expect(res.status).toBe(401);
  expect(getMemoryBahana()).toEqual([]);
});
