import { describe, expect, it } from "vitest";
import { asksToStop, CALL_WORDS } from "./call-words";
import { LANGS, LANGUAGES } from "./languages";

describe("every language", () => {
  it.each(LANGS.filter((l) => l !== "hi-IN"))("%s says it's an AI and that it records, in its own letters", (lang) => {
    const { greeting, when } = CALL_WORDS[lang as keyof typeof CALL_WORDS];
    expect(greeting).toContain("AI");
    expect(greeting).toContain("{name}");
    expect(when).toContain("{task}");
    expect(greeting).toMatch(LANGUAGES[lang].script);
  });
});
it.each([
  "Don't call me again", "please stop calling", "Mujhe phone mat karna", "मुझे फ़ोन मत करना", "ದಯವಿಟ್ಟು ಫೋನ್ ಮಾಡಬೇಡಿ", "இனி போன் பண்ணாதீங்க",
  "మళ్ళీ ఫోన్ చేయవద్దు", "पुन्हा फोन करू नका", "ਮੈਨੂੰ ਫ਼ੋਨ ਨਾ ਕਰੋ", "আমাকে আর ফোন করবেন না", "મને ફોન ના કરો", "ഇനി വിളിക്കരുത്", "ଆଉ ଫୋନ୍ କରନ୍ତୁ ନାହିଁ",
])("hears “%s”", (text) => expect(asksToStop(text)).toBe(true));
it.each(["Kal phone karunga", "Call me tomorrow", "ನಾಳೆ ಫೋನ್ ಮಾಡಿ", "फोन करना कल", "I will call the shop", "போன் பண்ணுங்க"])(
  "doesn't mishear “%s”", (text) => expect(asksToStop(text)).toBe(false));
