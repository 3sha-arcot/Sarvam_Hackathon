import { expect, test } from "vitest";
import { fill, GREETING, INSTRUCTIONS, VARIABLES } from "../../agent/prompt.ts";
import { calendar, firstLine, forAgent } from "./script";

const first = { customer_name: "Riya", task: "Kitchen cabinets", call_type: "first",
  today: "2026-12-28", promise_history: "", customer_answer: "" };
const promise = "budhvaar tak ho jayega";

test("the calendar is right across a month and year end", () => {
  expect(calendar("2026-12-30"))
    .toBe("30 December = budhvaar (aaj), 31 December = guruvaar (kal), " +
      "1 January = shukravaar (parso)");
});

test("the first line fits the kind of call", () => {
  expect(firstLine(first)).toBe("Kitchen cabinets ke baare mein poochhna tha. Kab tak ho jayega?");
  expect(firstLine({ ...first, call_type: "reminder", promise_history: promise }))
    .toBe(`Kitchen cabinets ke liye aapne kaha tha: "${promise}". Aapko kuch chahiye toh nahi?`);
  expect(firstLine({ ...first, call_type: "follow_up", promise_history: promise })).toMatch(/kaisa chal raha hai\?$/);
});

test("the customer's answer comes first", () => {
  const line = firstLine({ ...first, call_type: "follow_up", customer_answer: "Fridge ke paas, do switch." });
  expect(line).toMatch(/^Aapke sawaal ka jawab: "Fridge ke paas, do switch\."/);
});

test("the sample values in prompt.ts match what the code writes", () => {
  expect(forAgent(first)).toEqual(VARIABLES);
  expect(forAgent({ ...first, call_type: "reminder" }).offer_reminder).toBe("no");
});

test("the script uses every variable and leaves no gaps", () => {
  for (const name of Object.keys(VARIABLES)) expect(GREETING + INSTRUCTIONS).toContain(`{${name}}`);
  expect(fill(GREETING + INSTRUCTIONS, VARIABLES)).not.toMatch(/\{\w+\}/);
});
