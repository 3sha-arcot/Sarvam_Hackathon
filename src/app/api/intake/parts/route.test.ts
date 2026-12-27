import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as waits from "@/app/api/state/waits/route";
import { visitor } from "@/db/testing";
import { POST } from "./route";

const net = vi.fn<typeof fetch>();
beforeEach(() => { vi.stubEnv("SARVAM_FAKE", "1"); vi.stubEnv("SARVAM_API_KEY", "test"); vi.stubGlobal("fetch", net.mockReset()); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function asked(question: string) {
  const me = await visitor();
  const [first] = (await me.now()).tasks;
  await me.link({ forTaskId: first.id, title: "Switch", owner: "you", contactName: null, question });
  return { me, first, mine: await me.task("Switch") };
}
const long = "Switch kahan, kitne, aur kaunsa colour?";
const says = (parts: string[]) => net.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: JSON.stringify({ parts }) } }] }));

test("sample mode splits it without a model", async () => {
  const { me, mine, first } = await asked(long);
  expect(await (await me.call(POST, { body: { taskId: mine.id } })).json()).toEqual({ parts: ["Switch kahan", "kitne", "kaunsa colour"], sample: true });
  expect((await me.call(POST, { body: { taskId: first.id } })).status).toBe(409);
  expect(net).not.toHaveBeenCalled();
});
test.each([[["Switch kahan", "kitne"], ["Switch kahan", "kitne"]], [["Switch kahan", "kitne paise"], []]])("the model's parts %j become %j", async (given, kept) => {
  const { me, mine } = await asked(long);
  vi.stubEnv("SARVAM_FAKE", "0");
  says(given);
  expect(await (await me.call(POST, { body: { taskId: mine.id } })).json()).toEqual({ parts: kept, sample: false });
});
test("a single question is never sent", async () => {
  const { me, mine } = await asked("Switch kahan lagane hain?");
  vi.stubEnv("SARVAM_FAKE", "0");
  expect(await (await me.call(POST, { body: { taskId: mine.id } })).json()).toEqual({ parts: [], sample: false });
  expect(net).not.toHaveBeenCalled();
});

test("how long people wait for you comes from your own answers only", async () => {
  const { me, mine, first } = await asked("Kaunsa colour?");
  const wait = async (who = me) => (await (await who.call(waits.GET)).json()).wait;
  await me.jump("2026-12-30");
  await me.answer(mine.id, "Safed");
  expect(await wait()).toBeNull();
  await me.link({ forTaskId: first.id, title: "Handle", owner: "you", contactName: null, question: "Handle kaunsa?" });
  await me.answer((await me.task("Handle")).id, "Steel");
  expect(await wait()).toEqual({ days: 1, answers: 2 }); // two days, and the same day
  expect(await wait(await visitor())).toBeNull();
});
