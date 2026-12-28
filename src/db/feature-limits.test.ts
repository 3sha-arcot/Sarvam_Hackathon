import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { visitor } from "./testing";
import { left, paid, priceOf } from "./usage";

beforeEach(() => {
  vi.stubGlobal("kalPakkaMemory", undefined);
  vi.stubEnv("SARVAM_FAKE", "1");
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test.each(["mirror", "room", "dangal"] as const)("%s has an independent switch and daily allowance", async name => {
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

test("Dangal charges per fight and shares the IP and global caps across sessions", async () => {
  vi.stubEnv("SARVAM_OFF", "");
  expect(priceOf("dangal")).toBe(8);
  const fights = async (ip: string, count: number) => {
    const sessionId = (await visitor()).id;
    expect((await left(sessionId)).dangal).toBe(60);
    return paid({ sessionId, ip }, "dangal", count, async () => count);
  };
  await fights("192.0.2.2", 60);
  await fights("192.0.2.2", 60);
  await expect(fights("192.0.2.2", 1)).rejects.toMatchObject({ status: 429, message: /connection/ });
  for (let i = 3; i <= 6; i++) await fights("192.0.2." + i, 60);
  await fights("192.0.2.7", 40);
  await expect(fights("192.0.2.8", 1)).rejects.toMatchObject({ status: 429, message: /Everyone/ });
});
