import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

// The practice call, which works only in development. Booked calls are tested in src/app/api/calls/route.test.ts.
const GOOD = "practice/orgs/_/workspaces/_/apps/_/url";
const call = (path: string, site = "same-origin") =>
  GET(new NextRequest(`http://localhost/api/sarvam/${path}?interaction_type=chat&version=99`,
    { headers: { "sec-fetch-site": site } }), { params: Promise.resolve({ path: path.split("/") }) });
const upstream = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", upstream);
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const [k, v] of Object.entries({ SARVAM_FAKE: "0", SARVAM_VOICE_KEY: "secret-key", SARVAM_ORG_ID: "o",
    SARVAM_WORKSPACE_ID: "w", SARVAM_APP_ID: "a", SARVAM_APP_VERSION: "2" })) vi.stubEnv(k, v);
  upstream.mockReset().mockResolvedValue(Response.json({ url: "wss://x", reference_id: "r", extra: "hidden" }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

test("uses our own settings and ignores what the browser asked for", async () => {
  const res = await call(GOOD);
  expect(await res.json()).toEqual({ url: "wss://x", reference_id: "r" });
  const [url, init] = upstream.mock.calls[0];
  expect(url).toBe("https://apps.sarvam.ai/api/app-runtime/orgs/o/workspaces/w/apps/a/url?interaction_type=call&version=2");
  expect(init.headers).toEqual({ "X-API-Key": "secret-key" });
});

test.each([
  ["another Sarvam path", "practice/orgs/_/workspaces/_/apps/_/recordings", "same-origin", 404],
  ["a visitor who hasn't started", GOOD.replace("practice", crypto.randomUUID()), "same-origin", 401],
  ["another website", GOOD, "cross-site", 403],
])("refuses %s without contacting Sarvam", async (_, path, site, status) => {
  expect((await call(path, site)).status).toBe(status);
  expect(upstream).not.toHaveBeenCalled();
});

test("there are no practice calls on the public site", async () => {
  vi.stubEnv("NODE_ENV", "production");
  expect((await call(GOOD)).status).toBe(401);
  expect(upstream).not.toHaveBeenCalled();
});

test.each(["1", ""])("spends nothing when SARVAM_FAKE is %j", async (value) => {
  vi.stubEnv("SARVAM_FAKE", value);
  expect((await call(GOOD)).status).toBe(503);
  expect(upstream).not.toHaveBeenCalled();
});

test("never shows Sarvam's error or our key", async () => {
  upstream.mockResolvedValue(new Response("bad key secret-key", { status: 401 }));
  const res = await call(GOOD);
  expect(res.status).toBe(502);
  expect(await res.text()).not.toContain("secret-key");
});
