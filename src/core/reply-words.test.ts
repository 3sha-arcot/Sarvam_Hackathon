import { expect, test } from "vitest";
import { thanks, withLines } from "./reply-words";

const message = "Namaste Carpenter ji, sawaal: https://example.test/r/x";

test("without a choice the message stays exactly as it was", () =>
  expect(withLines(message, "hi-IN", { next: null, soon: null })).toBe(message));
test("what comes next is only the title of the work", () =>
  expect(withLines(message, "hi-IN", { next: "Kitchen cabinets", soon: "tomorrow" }))
    .toBe(`${message}\nIske baad “Kitchen cabinets” ka kaam shuru hoga.\nJawab kal tak de dein, koi jaldi nahi.`));
test("English for someone who reads English", () =>
  expect(withLines(message, "en-IN", { soon: "whenever" })).toContain("Answer when you have time."));
test("nothing is added in a language nobody has checked", () =>
  expect(withLines(message, "ta-IN", { next: "Cabinets", soon: "today" })).toBe(message));
test("a thank-you works without a name", () => {
  expect(thanks("Ramesh", "Table", "hi-IN")).toBe("Shukriya Ramesh ji! “Table” time par ho gaya.");
  expect(thanks(null, "Table", "en-IN")).toBe("Thank you! “Table” was done on time.");
});
