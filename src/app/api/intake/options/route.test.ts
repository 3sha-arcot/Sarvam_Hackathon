import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { visitor } from "@/db/testing";
import { POST } from "./route";

const net = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv("SARVAM_FAKE", "1");
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", net.mockReset());
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function stuck() {
  const me = await visitor();
  const [first] = (await me.now()).tasks;
  await me.link({ forTaskId: first.id, title: "Switch ki jagah", owner: "you", contactName: null, question: "Switch kahan lagane hain?" });
  return { me, first, mine: await me.task("Switch ki jagah") };
}
const says = (given: object) => net.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: JSON.stringify(given) } }] }));

test("sample mode says so, costs nothing and changes nothing", async () => {
  const { me, mine } = await stuck();
  const before = await me.now();
  const got = await (await me.call(POST, { body: { taskId: mine.id } })).json();
  expect(got).toMatchObject({ sample: true });
  expect(got.options).toHaveLength(2);
  expect(await me.now()).toEqual(before);
  expect(net).not.toHaveBeenCalled();
});

test("only for your own open question, on your own board", async () => {
  const { me, first, mine } = await stuck();
  vi.stubEnv("SARVAM_FAKE", "0");
  expect((await me.call(POST, { body: { taskId: first.id } })).status).toBe(409);
  expect((await (await visitor()).call(POST, { body: { taskId: mine.id } })).status).toBe(404);
  expect((await me.call(POST, { body: { taskId: mine.id, question: "Something else?" } })).status).toBe(400);
  await me.answer(mine.id, "Fridge ke paas");
  expect((await me.call(POST, { body: { taskId: mine.id } })).status).toBe(409);
  expect(net).not.toHaveBeenCalled();
});

test("Sarvam gets the question and the title, and nothing else from the board", async () => {
  const { me, mine } = await stuck();
  vi.stubEnv("SARVAM_FAKE", "0");
  says({ kind: "choice", options: ["Fridge ke paas", "Counter ke upar"] });
  expect(await (await me.call(POST, { body: { taskId: mine.id } })).json()).toEqual({ options: ["Fridge ke paas", "Counter ke upar"], sample: false });
  const sent = JSON.parse(String(net.mock.calls[0][1]?.body));
  expect(JSON.parse(sent.messages[1].content)).toEqual({ title: "Switch ki jagah", question: "Switch kahan lagane hain?" });
});

test.each([{ kind: "fact", options: ["Badi", "Chhoti"] }, { kind: "choice", options: ["Kal laga do", "Fridge ke paas"] }])(
  "a fact or a date is never suggested: %j", async (given) => {
    const { me, mine } = await stuck();
    vi.stubEnv("SARVAM_FAKE", "0");
    says(given);
    expect(await (await me.call(POST, { body: { taskId: mine.id } })).json()).toEqual({ options: [], sample: false });
  });

test("stays off when the model is switched off", async () => {
  const { me, mine } = await stuck();
  vi.stubEnv("SARVAM_OFF", "read");
  expect((await me.call(POST, { body: { taskId: mine.id } })).status).toBe(503);
});
