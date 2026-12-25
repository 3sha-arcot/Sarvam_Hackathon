import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { askPrism } from "./prism";
import { askJson } from "./sarvam";

const upstream = vi.fn();
const input = { task: "Kitchen cabinets", lastPromise: null, contactWords: "Wiring hi nahi hui" };
// `confidence` is deliberately different, because we must not use it.
const prism = (choice = "blocked") => Response.json({ model: "sarvam-prism", answers: {
  reply_type: { type: "choice", choice, confidence: 0.76, probabilities: {
    firm: 0.05, vague: 0.05, blocked: 0.8, done: 0.04, refused: 0.03, opt_out: 0.03 } },
  stuck_with: { type: "choice", choice: "another_worker", confidence: 0.6, probabilities: {
    contact: 0.1, another_worker: 0.7, supplier: 0.1, customer: 0.05, unclear: 0.05 } },
} });
const chat = (content: string | null) => Response.json({ choices: [{ message: { content } }] });

beforeEach(() => {
  vi.stubGlobal("fetch", upstream);
  vi.stubEnv("SARVAM_API_KEY", "secret-key");
  vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 500 });
  upstream.mockReset();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

test("reads the probability of the chosen answer, not the rescaled confidence", async () => {
  upstream.mockResolvedValue(prism());
  expect(await askPrism(input)).toEqual({ reply: "blocked", p: 0.8, stuckWith: "another_worker", stuckP: 0.7 });
});

test("sends only the keys Prism allows", async () => {
  upstream.mockResolvedValue(prism());
  await askPrism(input);
  const [url, init] = upstream.mock.calls[0];
  expect(url).toBe("https://api.sarvam.ai/v2/systemone");
  expect(init.headers["api-subscription-key"]).toBe("secret-key");
  const body = JSON.parse(init.body);
  expect(Object.keys(body)).toEqual(["model", "state", "questions"]);
  for (const q of Object.values(body.questions)) expect(Object.keys(q as object)).toEqual(["type", "instructions", "criteria"]);
});

test("refuses an answer that isn't one of ours", async () => {
  upstream.mockResolvedValue(prism("maybe"));
  await expect(askPrism(input)).rejects.toThrow();
});

test("tries again once when Sarvam is busy, but not when the request is wrong", async () => {
  upstream.mockResolvedValueOnce(new Response("", { status: 429 })).mockResolvedValueOnce(prism());
  expect((await askPrism(input)).reply).toBe("blocked");
  upstream.mockReset().mockResolvedValue(new Response("secret-key", { status: 422 }));
  await expect(askPrism(input)).rejects.toThrow("Sarvam /v2/systemone returned 422");
  expect(upstream).toHaveBeenCalledTimes(1);
});

test("a form that doesn't fit is asked for once more, then given up", async () => {
  const form = z.object({ n: z.number() });
  upstream.mockResolvedValueOnce(chat("Sure! Here it is")).mockResolvedValueOnce(chat('{"n":2}'));
  expect(await askJson(form, "s", "u")).toEqual({ n: 2 });
  upstream.mockReset().mockImplementation(async () => chat(null));
  await expect(askJson(form, "s", "u")).rejects.toThrow("didn't fill in the form");
  expect(upstream).toHaveBeenCalledTimes(2);
});
