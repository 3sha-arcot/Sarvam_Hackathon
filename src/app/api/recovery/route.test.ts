import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { scenario } from "@/core/recovery";
import { visitor } from "@/db/testing";
import { POST } from "./route";

const net = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv("SARVAM_FAKE", "1");
  vi.stubEnv("SARVAM_API_KEY", "test");
  vi.stubGlobal("fetch", net.mockReset());
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function setup() {
  const me = await visitor();
  const state = await me.now();
  const task = state.tasks[0];
  const body = scenario(state, [task], "2026-12-29", { [task.id]: "3" });
  return { me, body, state, task };
}

test("sample suggestion leaves promises unchanged and never spends live credits", async () => {
  const { me, state, body } = await setup();
  expect(await (await me.call(POST, { body })).json()).toMatchObject({ sample: true, focus: 0 });
  expect(await me.now()).toEqual(state);
  expect(net).not.toHaveBeenCalled();
});

test("rejects stale, foreign and out-of-range scenarios before inference", async () => {
  const { me, body } = await setup();
  vi.stubEnv("SARVAM_FAKE", "0");
  expect((await (await visitor()).call(POST, { body })).status).toBe(409);
  expect((await me.call(POST, { body: { ...body, today: "2026-12-27" } })).status).toBe(409);
  expect((await me.call(POST, { body: { ...body, steps: [{ ...body.steps[0], days: "366" }] } })).status).toBe(400);
  expect(net).not.toHaveBeenCalled();
});

test("honours a disabled model without sending a prompt", async () => {
  const { me, body } = await setup();
  vi.stubEnv("SARVAM_OFF", "read");
  expect((await me.call(POST, { body })).status).toBe(503);
  expect(net).not.toHaveBeenCalled();
});

const good = { focus: 0, suggestion: "Clear space for the cabinets.", reason: "A clear work area prevents setup delays." };
test.each([good, { ...good, focus: 2 }, { ...good, suggestion: "Call the carpenter tomorrow." }])(
  "validates structured recommendations %j", async result => {
    const { me, body, task, state } = await setup();
    vi.stubEnv("SARVAM_FAKE", "0");
    net.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] }));
    const response = await me.call(POST, { body });
    expect(response.status).toBe(result === good ? 200 : 502);
    if (response.ok) expect(await response.json()).toEqual({ ...good, sample: false });
    const payload = JSON.parse(String(net.mock.calls[0][1]?.body));
    expect(payload.model).toBe("sarvam-105b");
    expect(JSON.parse(payload.messages[1].content)).toEqual({
      slackDays: -2, steps: [{ title: task.title, index: 0, days: 3, owner: task.owner }],
    });
    expect(await me.now()).toEqual(state);
  });
