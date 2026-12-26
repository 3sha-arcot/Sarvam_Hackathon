import { afterEach, expect, test, vi } from "vitest";
import { visitor } from "@/db/testing";
import { reserveCall } from "@/db/limits";
import { getCall } from "@/db/calls";
import { writeWav } from "@/understand/wav";
import { POST } from "./route";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("only an approved, short recording from this visitor can produce an editable draft", async () => {
  vi.stubEnv("SARVAM_FAKE", "1");
  const external = vi.fn();
  vi.stubGlobal("fetch", external);
  const me = await visitor();
  const task = (await me.now()).tasks[0].id;
  await me.done(task, false);
  const { callId: id } = await reserveCall(me.id, task, "");
  const params = { id };
  const body = new FormData();
  const sound = writeWav({ rate: 16000, samples: new Int16Array(4000).fill(300) });
  body.set("audio", sound, "reply.wav");
  expect((await me.call(POST, { params, body })).status).toBe(400);
  body.set("consent", "yes");
  expect((await (await visitor()).call(POST, { params, body })).status).toBe(404);
  expect((await me.call(POST, { params, body, headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
  expect(await (await me.call(POST, { params, body })).json()).toMatchObject({ sample: true, text: expect.any(String) });
  expect((await getCall(me.id, id)).turns).toEqual([]);
  body.set("audio", writeWav({ rate: 16000, samples: new Int16Array(4000) }), "silent.wav");
  expect((await me.call(POST, { params, body })).status).toBe(422);
  body.set("audio", new Blob(["fake"], { type: "audio/wav" }), "invalid.wav");
  expect((await me.call(POST, { params, body })).status).toBe(422);
  body.set("audio", writeWav({ rate: 16000, samples: new Int16Array(480000) }), "long.wav");
  expect((await me.call(POST, { params, body })).status).toBe(400);
  expect(external).not.toHaveBeenCalled();
});
