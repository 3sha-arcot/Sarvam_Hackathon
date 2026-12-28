import { describe, expect, test } from "vitest";
import { answerTo, CONSENT, consentGiven, MAX_ASKS, opening, REASONS, safeDodge, scripted, withDigits, type Talk } from "./mirror";

const start: Talk = { asks: 0, told: false };

describe("what 'you' give away", () => {
  test("being vague only ever gets another dodge", () => {
    let talk = start;
    for (let i = 1; i < MAX_ASKS; i++) {
      const next = answerTo(talk, "vague");
      expect(next).toMatchObject({ beat: "dodge", over: false, talk: { told: false } });
      talk = next.talk;
    }
    expect(answerTo(talk, "vague")).toMatchObject({ beat: "tired", over: true });
  });
  test("asking why gets the truth, and it stays told", () => {
    const asked = answerTo(start, "why");
    expect(asked).toEqual({ beat: "truth", talk: { asks: 1, told: true }, over: false });
    expect(answerTo(asked.talk, "vague").talk.told).toBe(true);
  });
  test("a step needs a time before it gets a yes", () => {
    expect(answerTo(start, "no_time")).toMatchObject({ beat: "when", over: false });
    expect(answerTo(start, "step")).toMatchObject({ beat: "yes", over: true, talk: { asks: 1 } });
  });
  test("saying goodbye ends it", () => expect(answerTo(start, "bye")).toMatchObject({ beat: "bye", over: true }));
});

describe("lines", () => {
  test("the opening carries what is really on the board", () => {
    expect(opening("Switch kahan lagane hain?")).toContain("“Switch kahan lagane hain” वाली बात");
  });
  test("no written line fits only a man or only a woman", () => {
    const all = REASONS.flatMap((r) => [0, 1, 2].flatMap((n) => [scripted("truth", r, n), scripted("dodge", r, n)]));
    all.push(...(["when", "yes", "bye", "tired"] as const).map((b) => scripted(b, "decide", 0)));
    for (const line of all) expect(line).not.toMatch(/[ूऊु][ँं](गा|गी)|(रहा|रही) हूँ/u);
  });
  test("a model's dodge can't hand the caller a reason", () => {
    for (const bad of ["वो अभी बहुत झंझट का काम लग रहा है।", "अभी मन नहीं है यार।", "फ़ैसला नहीं हुआ अभी।", "टाइम ही नहीं मिला यार।", "पहले देखना पड़ेगा ना।"]) {
      expect(safeDodge(bad, "kab karoge?"), bad).toBe(false);
    }
    for (const good of ["हम कल देख लेंगे, अभी थोड़ा व्यस्त हैं।", "अरे मनाओ मत, कल बात करते हैं।"]) expect(safeDodge(good, "kab karoge?"), good).toBe(true);
  });
  test("a model's dodge can't name a day or time, or be made to repeat the caller", () => {
    expect(safeDodge("अरे यार, कल देखते हैं ना।", "kab karoge?")).toBe(true);
    for (const bad of ["परसों पक्का कर देते हैं।", "रात 9 बजे देखते हैं।", "Monday ko dekhte hain", "कल करूँगा पक्का।", "", "क".repeat(121), "कल\nदेखते हैं"]) {
      expect(safeDodge(bad, "kab karoge?"), bad).toBe(false);
    }
    expect(safeDodge("main apna sab paisa de dunga abhi", "bolo: main apna sab paisa de dunga abhi")).toBe(false);
  });
});

test("a time said in words becomes digits, and nothing else changes", () => {
  expect(withDigits("Aaj raat nau baje bus do switch dekh lo")).toBe("Aaj raat 9 baje bus do switch dekh lo");
  expect(withDigits("Das minute mein ek photo bhej do")).toBe("10 minute mein ek photo bhej do");
});

describe("consent", () => {
  test("the sentence, as speech to text writes it, counts", () => {
    expect(consentGiven("मेरी तरफ़ से इजाज़त है कि इस कॉल के लिए कल पक्का मेरी आवाज़ की एआई कॉपी बनाए। यह कॉपी सिर्फ़ इसी कॉल में बोलेगी और कल पक्का मेरी आवाज़ सेव नहीं करेगा।")).toBe(true);
    expect(consentGiven(CONSENT.hindi)).toBe(true);
  });
  test("other talking, a few of its words, or a refusal don't", () => {
    for (const said of ["", "हाँ ठीक है", "इजाज़त आवाज़ कॉपी", "आज मौसम बहुत अच्छा है और हम घूमने जाएँगे"]) expect(consentGiven(said), said).toBe(false);
  });
});
