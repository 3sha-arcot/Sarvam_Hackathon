import { expect, test } from "vitest";
import { excuseTitle } from "./bahana";

test("maps blocked excuses by who holds up the work", () => {
  expect(excuseTitle({ reply: "blocked", stuckWith: "supplier" })).toBe("Kapda Nahi Aaya Champion");
  expect(excuseTitle({ reply: "blocked", stuckWith: "another_worker" })).toBe("Blame Relay Master");
  expect(excuseTitle({ reply: "blocked", stuckWith: "customer" })).toBe("Asli Kal Aap Tha");
  expect(excuseTitle({ reply: "blocked", stuckWith: "unclear" })).toBe("Kisi Aur Ke Paas Ruka");
  expect(excuseTitle({ reply: "blocked" })).toBe("Kisi Aur Ke Paas Ruka");
});

test("maps every other reply type to a playful title", () => {
  expect(excuseTitle({ reply: "vague" })).toBe("Kal Ho Jayega Legend");
  expect(excuseTitle({ reply: "done" })).toBe("Bas Ready Hi Hai");
  expect(excuseTitle({ reply: "refused" })).toBe("Seedha Mana Boss");
  expect(excuseTitle({ reply: "opt_out" })).toBe("Do Not Call Ninja");
  expect(excuseTitle({ reply: "firm" })).toBe("Date Pakdi Gayi");
});

test("pinned-down outcome overrides excuse title", () => {
  expect(excuseTitle({ reply: "vague", outcome: "save_new_date" })).toBe("Date Pakdi Gayi");
});
