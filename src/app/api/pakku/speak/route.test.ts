import { afterEach, expect, test, vi } from "vitest";
import { visitor } from "@/db/testing";
import { pakkuAnswer } from "@/core/pakku";
import { POST } from "./route";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("Pakku only reads a current board answer and reuses the recording", async () => {
  vi.stubEnv("SARVAM_FAKE", "1");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const me = await visitor();
  const state = await me.now();
  const goal = state.tasks[0];
  const body = { id: goal.id, lang: "hi-IN", topic: "deadline", estimate: null,
    expected: pakkuAnswer(state, goal, "deadline", null) };
  expect((await (await visitor()).call(POST, { body })).status).toBe(404);
  expect((await me.call(POST, { body: { ...body, lang: "ur-IN" } })).status).toBe(400);
  expect((await me.call(POST, { body: { ...body, expected: "Other text" } })).status).toBe(409);
  const first = await (await me.call(POST, { body })).json();
  expect(first).toMatchObject({ language: "hi-IN", sample: true });
  expect(await (await me.call(POST, { body })).json()).toEqual(first);
  expect(await me.now()).toEqual(state);
  expect(fetch).not.toHaveBeenCalled();
});
