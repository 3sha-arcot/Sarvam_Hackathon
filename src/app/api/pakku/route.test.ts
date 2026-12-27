import { afterEach, expect, test, vi } from "vitest";
import { visitor } from "@/db/testing";
import { writeWav } from "@/understand/wav";
import { POST } from "./route";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("recording requires approval and produces a draft only", async () => {
  vi.stubEnv("SARVAM_FAKE", "1");
  const net = vi.fn();
  vi.stubGlobal("fetch", net);
  const me = await visitor();
  const before = await me.now();
  const body = new FormData();
  body.set("audio", writeWav({ rate: 16000, samples: new Int16Array(4000).fill(300) }), "question.wav");
  expect((await me.call(POST, { body })).status).toBe(400);
  body.set("consent", "yes");
  expect(await (await me.call(POST, { body })).json()).toMatchObject({ sample: true, text: expect.any(String) });
  expect(await me.now()).toEqual(before);
  expect(net).not.toHaveBeenCalled();
});

test("only question and previous topic reach the model, never board data", async () => {
  const me = await visitor();
  const before = await me.now();
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "test");
  const net = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({
    choices: [{ message: { content: JSON.stringify({ topic: "risk" }) } }],
  }));
  vi.stubGlobal("fetch", net);
  const body = { question: "Par kyun?", previous: "deadline" };
  expect((await me.call(POST, { body: { ...body, sessionId: "other" } })).status).toBe(400);
  expect((await me.call(POST, { body, headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
  expect(await (await me.call(POST, { body })).json()).toEqual({ topic: "risk", sample: false });
  expect(net).toHaveBeenCalledTimes(1);
  expect(JSON.parse(JSON.parse(String(net.mock.calls[0][1]?.body)).messages[1].content)).toEqual(body);
  expect(await me.now()).toEqual(before);
});

test("disabled inference does not send a question", async () => {
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_OFF", "read");
  const net = vi.fn();
  vi.stubGlobal("fetch", net);
  const me = await visitor();
  expect((await me.call(POST, { body: { question: "What first?" } })).status).toBe(503);
  expect(net).not.toHaveBeenCalled();
});
