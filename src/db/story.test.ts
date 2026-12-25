import { expect, test } from "vitest";
import { applyReply } from "./apply";
import { reserveCall } from "./limits";
import { heard, onDay, planOf, visitor } from "./testing";

const blocked = { reply: "blocked", stuckWith: "another_worker" } as const;

test("the whole kitchen story, up to the Thursday jump", async () => {
  const me = await visitor();

  // 1. A promise for Wednesday
  let s = await me.now();
  expect(s.today).toBe("2026-12-28");
  expect(s.tasks[0]).toMatchObject({ title: "Kitchen cabinets", contactName: "Carpenter", due: "2026-12-30" });
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "wait" });
  const cabinets = s.tasks[0].id;

  // 2. Wednesday, and it isn't done
  expect(planOf(await (await me.jump("2026-12-30")).json())).toEqual({ "Kitchen cabinets": "ask_you_if_done" });
  s = await (await me.done(cabinets, false)).json();
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "call_them" });
  expect(s.promises[0].kept).toBe(false);

  // 3. The carpenter blames the wiring
  const first = await reserveCall(me.id, cabinets, "");
  expect(first).toMatchObject({ type: "follow_up", variables: {
    customer_name: "Riya", task: "Kitchen cabinets", today: "2026-12-30",
    promise_history: "Cabinet budhvaar tak pakka", customer_answer: "",
  } });
  const carpenter = await applyReply(me.id, cabinets,
    heard({ ...blocked, blockerTitle: "Wiring", blockerContact: "Electrician" }));
  expect(carpenter.outcome).toBe("ask_who_is_blocking");
  expect(carpenter.state.tasks).toHaveLength(1); // nothing is linked until the user approves

  // 4. The user approves, and the electrician blames the customer
  s = await (await me.link(carpenter.proposal)).json();
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "wait_for_blocker", Wiring: "call_them" });
  const wiring = (await me.task("Wiring")).id;
  expect((await reserveCall(me.id, wiring, "")).type).toBe("first");
  const electrician = await applyReply(me.id, wiring, heard({ reply: "blocked", stuckWith: "customer",
    blockerTitle: "Switch positions", question: "Switch kahan lagane hain?" }));

  // 5. Asli kal: aap
  s = await (await me.link(electrician.proposal)).json();
  const you = s.tasks.find((t) => t.owner === "you")!;
  expect(you).toMatchObject({ title: "Switch positions", question: "Switch kahan lagane hain?" });
  expect(s.root[cabinets]).toEqual({ kind: "root", id: you.id });
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "wait_for_blocker", Wiring: "wait_for_blocker",
    "Switch positions": "ask_you_for_input" });

  // 6. One answer clears it, but the electrician was already called today
  s = await (await me.answer(you.id, "Fridge ke paas, do switch")).json();
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "wait_for_blocker", Wiring: "wait", "Switch positions": "nothing" });
  await expect(reserveCall(me.id, wiring, "")).rejects.toThrow("It isn't time");

  // 7. Thursday: the electrician gets the answer, and the carpenter still waits
  s = await (await me.jump("2026-12-31")).json();
  expect(planOf(s)).toMatchObject({ "Kitchen cabinets": "wait_for_blocker", Wiring: "call_them" });
  const second = await reserveCall(me.id, wiring, "");
  expect(second).toMatchObject({ type: "follow_up", variables: { customer_answer: "Fridge ke paas, do switch" } });

  // Afterwards: the wiring gets a date, is done, and only then is the carpenter called
  s = (await applyReply(me.id, wiring, heard({ reply: "firm", day: onDay("shukravaar"), quote: "Shukravaar ko pakka" }))).state;
  expect(s.tasks.find((t) => t.id === wiring)!.due).toBe("2027-01-01");
  await me.jump("2027-01-01");
  s = await (await me.done(wiring, true)).json();
  expect(planOf(s)).toMatchObject({ "Kitchen cabinets": "call_them", Wiring: "nothing" });
  expect(s.promises.map((p) => p.kept)).toEqual([false, true]);
  const last = await reserveCall(me.id, cabinets, ""); // and he hears that he can start
  expect(last).toMatchObject({ type: "follow_up", variables: { customer_answer: "Wiring ka kaam ho gaya hai" } });
});

test("the carpenter and the electrician blame each other", async () => {
  const me = await visitor();
  const cabinets = (await me.task("Kitchen cabinets")).id;
  const a = await applyReply(me.id, cabinets, heard({ ...blocked, blockerTitle: "Wiring", blockerContact: "Electrician" }));
  await me.link(a.proposal);
  const wiring = (await me.task("Wiring")).id;
  // They use another word for the same work, so it has to be matched by person.
  const b = await applyReply(me.id, wiring, heard({ ...blocked, blockerTitle: "Cabinet ka kaam", blockerContact: "carpenter" }));
  const s = await (await me.link(b.proposal)).json();
  expect(s.tasks).toHaveLength(2);
  expect(s.root[cabinets].kind).toBe("loop");
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "hand_back", Wiring: "hand_back" });

  // Only the user can end it. The electrician goes first, and the carpenter keeps waiting.
  const after = await (await me.unblock(wiring)).json();
  expect(planOf(after)).toEqual({ "Kitchen cabinets": "wait_for_blocker", Wiring: "call_them" });
  expect((await reserveCall(me.id, wiring, "")).variables.customer_answer).toBe("Pehle aap apna kaam kar dijiye");
  expect((await me.unblock(wiring)).status).toBe(409); // tapped twice
});

test("the electrician opts out, and the user gets the wiring done another way", async () => {
  const me = await visitor();
  const cabinets = (await me.task("Kitchen cabinets")).id;
  expect((await me.unblock(cabinets)).status).toBe(409); // nothing is in its way yet
  const a = await applyReply(me.id, cabinets, heard({ ...blocked, blockerTitle: "Wiring", blockerContact: "Electrician" }));
  await me.link(a.proposal);
  const wiring = (await me.task("Wiring")).id;
  expect((await me.unblock(cabinets)).status).toBe(409); // he can still be called
  expect(planOf((await applyReply(me.id, wiring, heard({ reply: "opt_out" }))).state))
    .toEqual({ "Kitchen cabinets": "hand_back", Wiring: "nothing" });
  expect((await (await visitor()).unblock(cabinets)).status).toBe(404); // another visitor can't

  const s = await (await me.unblock(cabinets)).json();
  expect(planOf(s)).toEqual({ "Kitchen cabinets": "call_them", Wiring: "nothing" });
  expect((await reserveCall(me.id, cabinets, "")).variables.customer_answer).toBe("Wiring ka kaam ho gaya hai");
});
