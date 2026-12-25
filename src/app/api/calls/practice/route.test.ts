import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const upstream = vi.fn();
const answer = (content: string) => Response.json({ choices: [{ message: { content } }] });
const turns = [{ who: "agent", text: "Namaste" }, { who: "contact", text: "haan" }];
const post = (body: unknown, site = "same-origin") => POST(new NextRequest("http://localhost/api/calls/practice",
  { method: "POST", headers: { "sec-fetch-site": site }, body: JSON.stringify(body) }));

beforeEach(() => {
  vi.stubGlobal("fetch", upstream);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("SARVAM_FAKE", "0");
  vi.stubEnv("SARVAM_API_KEY", "secret-key");
  upstream.mockReset();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

test("uses the agent's own script and hides the end marker", async () => {
  upstream.mockResolvedValue(answer("Theek hai, budhvaar tak. Dhanyavaad. [end]"));
  expect(await (await post({ turns })).json()).toEqual({ reply: "Theek hai, budhvaar tak. Dhanyavaad.", ended: true });
  const { messages } = JSON.parse(upstream.mock.calls[0][1].body);
  expect(messages[0].content).toContain("Kitchen cabinets ke baare mein poochhna tha.");
  expect(messages.at(-1)).toEqual({ role: "user", content: "haan" });
});

test("a question never ends the chat", async () => {
  upstream.mockResolvedValue(answer("Kya main yaad dila doon? [end]"));
  expect(await (await post({ turns })).json()).toEqual({ reply: "Kya main yaad dila doon?", ended: false });
});

test("the fake finishes a chat and spends nothing", async () => {
  vi.stubEnv("SARVAM_FAKE", "1");
  const three = [turns[1], turns[0], turns[1], turns[0], turns[1]];
  expect(await (await post({ turns: [turns[0], ...three] })).json()).toMatchObject({ ended: true });
  expect(upstream).not.toHaveBeenCalled();
});

test.each([
  ["another website", { turns }, "cross-site", 403],
  ["a chat where it isn't the agent's turn", { turns: turns.toReversed() }, "same-origin", 400],
  ["a very long message", { turns: [turns[0], { who: "contact", text: "a".repeat(501) }] }, "same-origin", 400],
])("refuses %s", async (_, body, site, status) => {
  expect((await post(body, site)).status).toBe(status);
  expect(upstream).not.toHaveBeenCalled();
});

test("doesn't exist on the public site", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect((await post({ turns })).status).toBe(404);
  expect(upstream).not.toHaveBeenCalled();
});

test("says something useful when Sarvam is busy", async () => {
  upstream.mockResolvedValue(new Response("slow down", { status: 429 }));
  const res = await post({ turns });
  expect(res.status).toBe(502);
  expect((await res.json()).error).toMatch(/try again/i);
});
