import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { patient } from "./client";

const URL = "https://database.test/rest/v1/sessions";
/** A connection that opens and then says nothing. */
const stuck = (_: unknown, init?: RequestInit) => new Promise<Response>((_ok, no) => {
  init?.signal?.addEventListener("abort", () => no(init.signal!.reason));
});
const ask = vi.fn<typeof fetch>();

beforeEach(() => { vi.useFakeTimers(); ask.mockReset(); vi.stubGlobal("fetch", ask); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("reading tries a new connection when the first one is stuck", async () => {
  ask.mockImplementationOnce(stuck).mockResolvedValueOnce(new Response("ok"));
  const reply = patient(URL);
  await vi.advanceTimersByTimeAsync(4_000);
  expect(await (await reply).text()).toBe("ok");
  expect(ask).toHaveBeenCalledTimes(2);
});

test("a change is never sent twice, and gives up in the end", async () => {
  ask.mockImplementation(stuck);
  const reply = expect(patient(URL, { method: "POST", body: "{}" })).rejects.toThrow("didn't reply in time");
  await vi.advanceTimersByTimeAsync(15_000);
  await reply;
  expect(ask).toHaveBeenCalledTimes(1);
});

test("a quick reply is left alone", async () => {
  ask.mockResolvedValue(new Response("ok"));
  await patient(URL);
  await vi.advanceTimersByTimeAsync(60_000);
  expect(ask).toHaveBeenCalledTimes(1);
  expect(ask.mock.calls[0][1]!.signal!.aborted).toBe(false);
});
