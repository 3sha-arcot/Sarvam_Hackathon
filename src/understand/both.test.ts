import { describe, expect, it } from "vitest";
import { heard, onDay } from "@/db/testing";
import { agree } from "./understand";

const LINE = "ಬುಧವಾರ ಮುಗಿಯುತ್ತದೆ";
describe("a call read in two languages", () => {
  it("keeps a day both agree on, and their own words", () => {
    const own = heard({ reply: "firm", day: onDay("budhvaar"), quote: LINE });
    expect(agree(own, heard({ reply: "firm", day: onDay("budhvaar"), quote: "budhvaar tak" }), [LINE])).toMatchObject({
      reply: "firm", p: 0.95, quote: LINE, day: { word: "budhvaar" },
    });
  });
  it("asks you when they disagree, or when only one could be read", () => {
    expect(agree(heard({ reply: "firm" }), heard({ reply: "blocked" }), [LINE]).p).toBe(0);
    expect(agree(heard({ reply: "firm" }), null, [LINE]).p).toBe(0);
  });
  it("has no day when the two days differ", () => {
    const got = agree(heard({ reply: "firm", day: onDay("budhvaar") }), heard({ reply: "firm", day: onDay("shukravaar") }), ["ಸರಿ"]);
    expect(got.day.word).toBeNull();
  });
  it("obeys an opt-out from either reading", () => {
    expect(agree(heard({ reply: "vague" }), heard({ reply: "opt_out" }), [LINE]).reply).toBe("opt_out");
    expect(agree(heard({ reply: "vague" }), null, ["ಫೋನ್ ಮಾಡಬೇಡಿ"])).toMatchObject({ reply: "opt_out", quote: "ಫೋನ್ ಮಾಡಬೇಡಿ" });
  });
});
