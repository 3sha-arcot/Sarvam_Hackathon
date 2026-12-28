import { afterEach, expect, test, vi } from "vitest";
import { visitor } from "./testing";
import { left, paid } from "./usage";

afterEach(() => vi.unstubAllEnvs());

test.each(["mirror", "room", "dangal"] as const)("%s has an independent switch and daily allowance", async name => {
  vi.stubEnv("SARVAM_FAKE", "1");
  const who = { sessionId: (await visitor()).id, ip: "192.0.2.1" };
  const work = vi.fn(async () => "done");
  vi.stubEnv("SARVAM_OFF", name);
  await expect(paid(who, name, 1, work)).rejects.toMatchObject({ status: 503 });
  expect(work).not.toHaveBeenCalled();
  const before = await left(who.sessionId);
  vi.stubEnv("SARVAM_OFF", "");
  await paid(who, name, before[name], work);
  await expect(paid(who, name, 1, work)).rejects.toMatchObject({ status: 429 });
  expect(work).toHaveBeenCalledTimes(1);
  expect(await left(who.sessionId)).toEqual({ ...before, [name]: 0 });
});
