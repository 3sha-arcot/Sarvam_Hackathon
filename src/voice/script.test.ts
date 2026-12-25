import { expect, test } from "vitest";
import { fill, GREETING, INSTRUCTIONS, VARIABLES } from "../../agent/prompt.ts";
import { describeToday, withNone } from "./script";

test("today names the next two weekdays, across a month and year end", () => {
  expect(describeToday("2026-12-28")).toBe("somvaar, 28 December (kal mangalvaar, parso budhvaar)");
  expect(describeToday("2026-12-31")).toBe("guruvaar, 31 December (kal shukravaar, parso shanivaar)");
  expect(describeToday("2027-01-01")).toBe("shukravaar, 1 January (kal shanivaar, parso ravivaar)");
});

test("empty and missing variables become none, and unknown ones are dropped", () => {
  const out = withNone({ customer_name: "Riya", promise_history: "  ", secret: "x" });
  expect(out).toMatchObject({ customer_name: "Riya", promise_history: "none", customer_answer: "none" });
  expect(out).not.toHaveProperty("secret");
});

test("the script uses every variable and leaves no gaps", () => {
  for (const name of Object.keys(VARIABLES)) expect(GREETING + INSTRUCTIONS).toContain(`{${name}}`);
  expect(fill(GREETING + INSTRUCTIONS, VARIABLES)).not.toMatch(/\{\w+\}/);
});
