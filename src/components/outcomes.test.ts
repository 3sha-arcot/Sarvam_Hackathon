import { expect, test } from "vitest";
import type { Outcome } from "@/contracts/types";
import { replyChanges, type Snapshot } from "@/core/changes";
import { resolveDate } from "@/core/dates";
import { CALLED_TASK, RESULTS } from "./fixtures";
import { blamesBack, corrected, firstGuess, lastDay, MEANINGS, peopleYouKnow, whatChanged, type Meaning } from "./outcomes";

const TODAY = "2026-12-30";
const u = RESULTS["Not sure what they meant"].understanding;

test("every way a call can end has a heading and a line, and the gallery shows all of them", () => {
  const every: Record<Outcome, true> = { save_new_date: true, ask_who_is_blocking: true, confirm_with_you: true, tell_you: true,
    try_again_later: true, never_call_again: true, check_with_you: true };
  expect([...new Set(Object.values(RESULTS).map((r) => r.outcome))].toSorted()).toEqual(Object.keys(every).toSorted());
  for (const r of Object.values(RESULTS)) {
    const { title, line } = whatChanged(r, CALLED_TASK);
    expect(title).toMatch(/\S/);
    expect(line).toMatch(/[.?]$/);
  }
});

test("the lines say who and when", () => {
  expect(whatChanged(RESULTS["A new date"], CALLED_TASK).line).toBe("We’ll check on Friday 1 January.");
  expect(whatChanged(RESULTS["Blames another worker"], CALLED_TASK)).toEqual({
    title: "Shall we ask the electrician?", line: "The carpenter can’t go on until this is done: Wiring." });
  expect(whatChanged(RESULTS["Another worker, not named"], CALLED_TASK).title).toBe("Someone else is holding this up");
  expect(whatChanged(RESULTS["Blames someone who waits for them"], CALLED_TASK)).toEqual({
    title: "They’re waiting for each other", line: "The carpenter says the electrician has to go first." });
  expect(whatChanged(RESULTS["Blames you"], CALLED_TASK).title).toBe("They say it’s waiting for you");
  expect(whatChanged(RESULTS["A delivery with a day"], CALLED_TASK).line).toBe("We’ll check on Friday 1 January.");
  expect(whatChanged(RESULTS["A delivery with no day"], CALLED_TASK).title).toBe("Waiting for a delivery");
});

test("someone on your board is offered, but only the one waiting for this call is chosen for you", () => {
  const back = RESULTS["Blames someone who waits for them"].state, maybe = RESULTS["Maybe someone you know"].state;
  expect(peopleYouKnow(maybe, CALLED_TASK).map((t) => t.title)).toEqual(["Wiring"]);
  expect(peopleYouKnow(RESULTS["Blames another worker"].state, CALLED_TASK)).toEqual([]);
  expect(blamesBack(back, CALLED_TASK, " electrician ")?.title).toBe("Wiring");
  expect(blamesBack(maybe, CALLED_TASK, "Electrician")).toBeUndefined(); // he may have other work too
  expect(blamesBack(back, CALLED_TASK, null)).toBeUndefined();
});

test("the first guess is what the models thought, and never a past day", () => {
  expect(firstGuess(u, TODAY)).toMatchObject({ meaning: "firm", due: "2026-12-31" });
  expect(firstGuess({ ...u, day: { ...u.day, inDays: null, word: "kal", tense: "past" } }, TODAY).due).toBe("");
  expect(firstGuess(RESULTS["Blames you"].understanding, TODAY).meaning).toBe("you");
  expect(firstGuess({ ...u, reply: "blocked", stuckWith: "unclear" }, TODAY).meaning).toBe("vague");
});

test("the day you pick comes back as the same date", () => {
  for (const due of [TODAY, "2027-01-02", lastDay(TODAY)]) {
    const fixed = corrected(u, { ...firstGuess(u, TODAY), due }, TODAY);
    expect(resolveDate(fixed.day, TODAY)).toBe(due);
  }
});

// What lane A does with each correction, once /confirm has set both probabilities to 1.
test.each<[Meaning, Outcome]>([["firm", "save_new_date"], ["vague", "try_again_later"], ["worker", "ask_who_is_blocking"],
  ["you", "ask_who_is_blocking"], ["supplier", "try_again_later"], ["done", "confirm_with_you"], ["refused", "tell_you"], ["opt_out", "never_call_again"],
])("choosing %s leads to %s", (meaning, outcome) => {
  expect(Object.keys(MEANINGS)).toHaveLength(8);
  const fixed = corrected(u, { meaning, due: "2027-01-01", title: " Wiring ", name: "Electrician", question: "Switch kahan?" }, TODAY);
  const s: Snapshot = { today: TODAY, kind: "story", contacts: [], promises: [], tasks: [CALLED_TASK] };
  const { outcome: got, proposal } = replyChanges(s, CALLED_TASK, { ...fixed, p: 1, stuckP: 1 }, () => "new");
  expect(got).toBe(outcome);
  expect(proposal && [proposal.owner, proposal.title, proposal.contactName, proposal.question]).toEqual(
    meaning === "worker" ? ["contact", "Wiring", "Electrician", null] : meaning === "you" ? ["you", "Wiring", null, "Switch kahan?"] : null);
});
