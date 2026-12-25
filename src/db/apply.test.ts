// Every row of the table in docs/CONTRACTS.md, section 4.
import { beforeEach, expect, test } from "vitest";
import { applyReply } from "./apply";
import { heard, onDay, planOf, visitor } from "./testing";

let me: Awaited<ReturnType<typeof visitor>>;
let id: string;
const reply = (edit: Parameters<typeof heard>[0]) => applyReply(me.id, id, heard(edit));

beforeEach(async () => {
  me = await visitor();
  id = (await me.now()).tasks[0].id;
});

test("save_new_date adds a promise and sets the date", async () => {
  const r = await reply({ reply: "firm", day: onDay("parso"), quote: "Parso pakka", nudgeOk: true });
  expect(r).toMatchObject({ outcome: "save_new_date", proposal: null });
  expect(r.state.tasks[0]).toMatchObject({ due: "2026-12-30", nudgeOk: true });
  expect(r.state.promises.at(-1)).toMatchObject({
    taskId: id, words: "Parso pakka", saidOn: "2026-12-28", due: "2026-12-30", kept: null });
});

test.each([
  ["the day is unclear", { ...onDay("kal"), tense: "unclear" as const }],
  ["the day has already gone", { ...onDay("kal"), tense: "past" as const }],
])("a firm reply saves no promise when %s", async (_, day) => {
  const r = await reply({ reply: "firm", day });
  expect(r.outcome).toBe("try_again_later");
  expect(r.state.tasks[0].due).toBeNull();
  expect(r.state.promises).toHaveLength(1);
});

test("try_again_later clears the date, so the planner calls again", async () => {
  const r = await reply({ reply: "vague", day: onDay("kal") });
  expect(r.outcome).toBe("try_again_later");
  expect(r.state.tasks[0].due).toBeNull();
});

test("stuck with a worker: proposes a link and saves nothing new", async () => {
  const r = await reply({ reply: "blocked", stuckWith: "another_worker", blockerTitle: "Wiring", blockerContact: "Electrician" });
  expect(r).toMatchObject({ outcome: "ask_who_is_blocking", proposal: {
    forTaskId: id, title: "Wiring", owner: "contact", contactName: "Electrician", question: null } });
  expect(r.state.tasks).toHaveLength(1);
  expect(r.state.tasks[0]).toMatchObject({ due: null, blockedBy: null });
});

test("stuck with the customer: proposes a task for you", async () => {
  const r = await reply({ reply: "blocked", stuckWith: "customer", blockerTitle: "Handle design", question: "Kaunsa handle?" });
  expect(r.proposal).toEqual({
    forTaskId: id, title: "Handle design", owner: "you", contactName: null, question: "Kaunsa handle?" });
  expect(r.state.tasks[0].due).toBeNull();
});

test("waiting on a supplier: checks on the day they gave, or tries again later", async () => {
  const later = await reply({ reply: "blocked", stuckWith: "supplier" });
  expect(later).toMatchObject({ outcome: "try_again_later", proposal: null });
  const r = await reply({ reply: "blocked", stuckWith: "supplier", day: onDay("shanivaar") });
  expect(r).toMatchObject({ outcome: "ask_who_is_blocking", proposal: null });
  expect(r.state.tasks[0].due).toBe("2027-01-02");
  expect(r.state.promises).toHaveLength(1); // a delivery date isn't their promise
});

test.each(["unclear", "contact"] as const)("blocked but stuck with %s means try again later", async (stuckWith) => {
  expect(await reply({ reply: "blocked", stuckWith })).toMatchObject({ outcome: "try_again_later", proposal: null });
});

test("confirm_with_you and check_with_you change nothing", async () => {
  const before = await me.now();
  expect(await reply({ reply: "done" })).toMatchObject({ outcome: "confirm_with_you", state: before });
  expect(await reply({ reply: "firm", p: 0.7, day: onDay("kal"), nudgeOk: true }))
    .toMatchObject({ outcome: "check_with_you", state: before });
  expect(await reply({ reply: "blocked", stuckWith: "another_worker", stuckP: 0.74 }))
    .toMatchObject({ outcome: "check_with_you", proposal: null, state: before });
});

test("not knowing who it's stuck with doesn't matter when nothing is stuck", async () => {
  expect((await reply({ reply: "firm", stuckWith: "unclear", stuckP: 0.4, day: onDay("kal") })).outcome).toBe("save_new_date");
});

test("tell_you stops the task", async () => {
  const r = await reply({ reply: "refused" });
  expect(r.outcome).toBe("tell_you");
  expect(r.state.tasks[0].status).toBe("stopped");
});

test("an opt-out is permanent and covers all of their tasks", async () => {
  const shelf = { title: "Bookshelf", contactName: "carpenter", words: "Kal pakka", saidOn: "2026-12-28",
    day: onDay("kal"), due: "2026-12-29" };
  await me.add(shelf);
  await me.add({ ...shelf, title: "Blouse", contactName: "Tailor" });
  const r = await reply({ reply: "opt_out", p: 0.2 }); // obeyed even when unsure
  expect(r.outcome).toBe("never_call_again");
  expect(r.state.tasks.map((t) => [t.title, t.status]))
    .toEqual([["Kitchen cabinets", "stopped"], ["Bookshelf", "stopped"], ["Blouse", "open"]]);

  const again = await me.add(shelf);
  expect(again.status).toBe(409);
  expect((await again.json()).error).toMatch(/asked us not to call/);

  // Someone else blames them. The chain is shown, but they still aren't called.
  const blouse = (await me.task("Blouse")).id;
  const s = await (await me.link({ forTaskId: blouse, title: "Hanger", owner: "contact", contactName: "Carpenter", question: null })).json();
  expect(planOf(s)).toMatchObject({ Blouse: "hand_back", Hanger: "nothing" });
});

test("a call that ends after the task was closed changes nothing, unless they opt out", async () => {
  await me.done(id, true);
  await expect(reply({ reply: "firm", day: onDay("kal") })).rejects.toThrow("already finished");
  expect((await reply({ reply: "opt_out" })).state.tasks[0].status).toBe("done");
  const s = await me.add({ title: "Bookshelf", contactName: "Carpenter", words: "", saidOn: "2026-12-28", day: onDay("kal"), due: null });
  expect(s.status).toBe(409);
});

test("done judges the latest promise, and a broken one stays broken", async () => {
  await me.done(id, false);
  let s = await (await me.done(id, true)).json();
  expect(s.tasks[0].status).toBe("done");
  expect(s.promises[0].kept).toBe(false);
  s = await (await me.done(id, true)).json(); // tapped twice
  expect(s.tasks[0].status).toBe("done");
  expect((await me.done(id, false)).status).toBe(409);
});

test("approving the same link twice adds one task", async () => {
  const proposal = { forTaskId: id, title: "Wiring", owner: "contact", contactName: "Electrician", question: null };
  await me.link(proposal);
  const s = await (await me.link(proposal)).json();
  expect(s.tasks).toHaveLength(2);
});
