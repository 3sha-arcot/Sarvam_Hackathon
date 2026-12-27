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

const says = (result: object) => Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] });
const good = { focus: 0, suggestion: "Clear space for the cabinets.", reason: "A clear work area prevents setup delays." };
test.each([good, { ...good, focus: 2 }, { ...good, suggestion: "Call the carpenter tomorrow." }, { ...good, reason: "..." }])(
  "validates structured recommendations %j", async result => {
    const { me, body, task, state } = await setup();
    vi.stubEnv("SARVAM_FAKE", "0");
    net.mockImplementation(async () => says(result));
    const response = await me.call(POST, { body });
    expect(response.status).toBe(200);
    expect(net).toHaveBeenCalledTimes(result === good ? 1 : 2);
    const shown = await response.json();
    if (result === good) expect(shown).toEqual({ ...good, sample: false });
    else expect(shown).toMatchObject({ plain: true, focus: 0, suggestion: "Prepare the materials and access needed for the first step." });
    const payload = JSON.parse(String(net.mock.calls[0][1]?.body));
    expect(payload.model).toBe("sarvam-105b");
    expect(JSON.parse(payload.messages[1].content)).toEqual({
      slackDays: -2, steps: [{ title: task.title, index: 0, days: 3, doneBy: "worker" }],
    });
    expect(await me.now()).toEqual(state);
  });

test("an answer that breaks a rule is asked for again, not shown and not an error", async () => {
  const { me, body } = await setup();
  vi.stubEnv("SARVAM_FAKE", "0");
  // What it really said, when we still told it each step belongs to a "contact".
  net.mockResolvedValueOnce(says({ ...good, reason: "This addresses the dependency on contact for wiring." })).mockResolvedValueOnce(says(good));
  const response = await me.call(POST, { body });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ...good, sample: false });
});

test("when Sarvam is down it says so, instead of passing off our own tip", async () => {
  const { me, body } = await setup();
  vi.stubEnv("SARVAM_FAKE", "0");
  net.mockImplementation(async () => new Response("{}", { status: 503 }));
  expect((await me.call(POST, { body })).status).toBeGreaterThanOrEqual(500);
});
