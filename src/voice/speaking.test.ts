import { expect, test } from "vitest";
import { speakingMeter } from "./speaking";

test("a pause between words still counts as talking, a longer one doesn't", () => {
  const m = speakingMeter(600);
  expect(m.isSpeaking(0)).toBe(false);
  m.heard(0.2, 1000);
  m.heard(0, 1400); // silence the server keeps sending
  expect(m.isSpeaking(1500)).toBe(true);
  m.heard(0, 1590);
  expect(m.isSpeaking(1600)).toBe(false);
});

test("an interruption stops it at once", () => {
  const m = speakingMeter();
  m.heard(0.2, 1000);
  m.interrupted();
  expect(m.isSpeaking(1001)).toBe(false);
});
