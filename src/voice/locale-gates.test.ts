import { afterEach, expect, test, vi } from "vitest";
import { LANGS } from "@/core/languages";
import { createDub } from "./dubbing";
import { canSpeak } from "./sarvam";
import { speak } from "./tts";
import { labels } from "./labels";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("an environment variable cannot enable an unsupported agent or inject a path", () => {
  vi.stubEnv("SARVAM_AGENT_LOCALES", "ur-IN=test@2,ta-IN=../agent@3,as-IN=assamese@2,kn-IN=unversioned");
  expect(canSpeak("ur-IN")).toBe(false);
  expect(canSpeak("ta-IN")).toBe(false);
  expect(canSpeak("kn-IN")).toBe(false);
  expect(canSpeak("as-IN")).toBe(true);
  expect(canSpeak("hi-IN")).toBe(true);
});

test("unsupported speech and dubbing fail before any provider call", async () => {
  vi.stubEnv("SARVAM_FAKE", "0");
  const external = vi.fn();
  vi.stubGlobal("fetch", external);
  await expect(speak("Text", "as-IN")).rejects.toMatchObject({ code: "bad_request" });
  await expect(createDub("en-IN", "ur-IN")).rejects.toMatchObject({ code: "bad_request" });
  expect(external).not.toHaveBeenCalled();
});

test.each(LANGS)("%s exposes recording and explicit transcription consent", (lang) => {
  expect(labels[lang].consent).toContain("Sarvam");
  expect(Object.values(labels[lang]).every((s) => !!s.trim())).toBe(true);
});
