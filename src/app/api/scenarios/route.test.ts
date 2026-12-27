import { expect, test } from "vitest";
import { visitor } from "@/db/testing";
import { csv, week } from "@/core/progress";
import { GET, POST } from "./route";

test("saved scenarios are private, removable and never change promises", async () => {
  const a = await visitor(), b = await visitor();
  const before = await a.now();
  const goal = before.tasks[0].id;
  const body = { action: "save", goal, name: "Winter", target: before.today, days: { [goal]: "2" } };
  expect((await b.call(POST, { body })).status).toBe(409);
  expect((await a.call(POST, { body })).status).toBe(200);
  expect((await a.call(POST, { body })).status).toBe(409);
  expect(await (await b.call(GET)).json()).toEqual([]);
  expect(await (await a.call(GET)).json()).toMatchObject([{ name: "Winter", goal }]);
  expect(await (await a.call(POST, { body: { action: "remove", name: "Winter" } })).json()).toEqual([]);
  expect(await a.now()).toEqual(before);
});

test("a seven-day report crosses years without leaking quotes", async () => {
  const state = await (await visitor()).now();
  const promises = ["2026-12-25", "2026-12-26", "2027-01-01", "2027-01-02"].map(saidOn =>
    ({ ...state.promises[0], saidOn, words: "private", kept: saidOn === "2027-01-01" ? true : null }));
  const data = week({ ...state, today: "2027-01-01", promises });
  expect(data.totals).toEqual({ total: 2, kept: 1, missed: 0, pending: 1 });
  expect(csv(data)).not.toContain("private");
  expect(data.rows).toHaveLength(7);
});
