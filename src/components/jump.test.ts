import { expect, test } from "vitest";
import { copyIn, COPY, hasCopy } from "./copy";
import { matches } from "./jump";

test("the jump list finds the start of any word, in any script", () => {
  expect(matches("", "Kitchen cabinets")).toBe(true);
  expect(matches("cab", "Kitchen cabinets · Carpenter")).toBe(true);
  expect(matches("carp kit", "Kitchen cabinets · Carpenter")).toBe(true);
  expect(matches("abinets", "Kitchen cabinets")).toBe(false);
  expect(matches("से", "सेटिंग")).toBe(true);
});
test("every new line exists in English and Hindi, and other languages are told it's English", () => {
  for (const [en, hi] of Object.values(COPY)) {
    expect(en.trim()).not.toBe("");
    expect(hi).toMatch(/[ऀ-ॿ]/);
    expect(en + hi).not.toMatch(/[—–]/);
  }
  expect(copyIn("hi-IN", "code")).toBe("कोड देखें");
  expect(copyIn("ta-IN", "code")).toBe("The code");
  expect(hasCopy("ta-IN")).toBe(false);
});
