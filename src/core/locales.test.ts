import { expect, test } from "vitest";
import { INDIAN_LOCALES, LOCALES, type LocaleContext } from "../contracts/locales.ts";
import type { TaskDraft } from "../contracts/types.ts";
import { capability, direction, getLocaleContext, legacyTag, localeTag, normalizeLocale,
  OPERATIONS, providerCode, translationPath } from "./languages.ts";

test("22 scheduled languages and supplemental English", () => {
  expect(new Set(INDIAN_LOCALES).size).toBe(22);
  expect(new Set(LOCALES).size).toBe(23);
  expect(LOCALES).toContain("en");
  for (const value of ["unknown", "auto", "en-US", "xx", "constructor", "__proto__", null, 4]) {
    expect(normalizeLocale(value)).toBeNull();
  }
});

test.each(LOCALES)("%s normalizes aliases and separates codes from live availability", (id) => {
  for (const alias of [id, localeTag(id), legacyTag(id), id.toUpperCase() + "_in"]) {
    expect(normalizeLocale(alias)).toBe(id);
  }
  const common = ["hi","bn","gu","kn","ml","mr","or","pa","ta","te","en"].includes(id);
  for (const op of OPERATIONS) {
    const available = capability(id, op);
    expect(available.availability).not.toBe("verified");
    const expected = ["voiceClone","dubbing","voiceAgent"].includes(op) ? common || id === "as"
      : ["translateConversational","transliterate","tts","llmDirect","prismDirect"].includes(op) ? common
      : op !== "identifyText";
    expect(available.documented).toBe(expected);
    const code = providerCode(id, op);
    if (!expected || ["voiceAgent", "llmDirect", "prismDirect"].includes(op)) expect(code).toBeNull();
    else if (id === "or") expect(code).toBe(
      ["sttRealtime","dictate","documentTranslate","documentParse","documentExtract","dubbing"].includes(op)
        ? "or-IN" : "od-IN");
    else expect(code).toBe(id + "-IN");
  }
  expect(direction(id)).toBe(["ks","sd","ur"].includes(id) ? "rtl" : "ltr");
  expect(translationPath(id, id)).toEqual([]);
});

test("UI changes leave contact, input and original evidence alone", () => {
  const before: LocaleContext = { uiLocale: "bn", inputLocale: "auto", contactLocale: "ks", replyLocale: "ur" };
  const legacy: TaskDraft = { title: "Repair", contactName: null, words: "کل", saidOn: "2026-12-26",
    due: null, day: { word: null, tense: "unclear", dayOfMonth: null, inDays: null } };
  expect(legacy.localizedEvidence).toBeUndefined();
  expect(getLocaleContext(before, { uiLocale: "ta" })).toEqual({ ...before, uiLocale: "ta" });
  expect(direction("ks", "Deva")).toBe("ltr");
  expect(normalizeLocale("od")).toBe("or");
  expect(translationPath("sd","sat")).toEqual(["en","sat"]);
  expect(capability("ur","voiceAgent").mode).toBe("text_fallback");
  expect(capability("as","tts").mode).toBe("text_fallback");
});
