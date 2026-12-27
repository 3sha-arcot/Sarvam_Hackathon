import type { NextRequest } from "next/server";
import { z } from "zod";
import { defaultTiming } from "@/core/progress";
import { forecast, pathTo } from "@/core/recovery";
import { answer, UserError } from "@/db/errors";
import { add, byKey, commit, edit, stale } from "@/db/items";
import { getSession, getVisitor } from "@/db/session";
import { getState } from "@/db/state";
import { requireExtras } from "@/db/store";

const key = "recovery-plans";
async function read(id: string) {
  requireExtras();
  return byKey(id, "preference", key);
}
export const GET = (req: NextRequest) => answer(async () =>
  (await read((await getSession(req)).id))?.data.scenarios ?? []);

const name = z.string().trim().min(1).max(40);
const body = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("remove"), name }),
  z.strictObject({ action: z.literal("save"), name, goal: z.uuid(), target: z.iso.date(),
    timing: z.strictObject({ wait: z.int().min(0).max(30), choice: z.union([z.literal(""), z.uuid()]),
      reduction: z.int().min(0).max(365) }).default(defaultTiming),
    days: z.record(z.uuid(), z.string().regex(/^\d{1,3}$/)) }),
]);

export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getVisitor(req);
  const input = body.parse(await req.json());
  const record = await read(id);
  const before = record?.data.scenarios ?? [];
  const scenarios = before.filter(p => p.name !== input.name);
  if (input.action === "remove") {
    if (scenarios.length === before.length) throw stale();
  } else {
    if (before.length !== scenarios.length) throw new UserError(409, "Choose a different name for this scenario.");
    if (before.length >= 10) throw new UserError(400, "Remove a scenario before saving another.");
    const state = await getState(id);
    const { steps } = pathTo(state.tasks, input.goal);
    const plan = forecast(state.today, input.target, steps, input.days);
    if (!plan || Object.keys(input.days).length !== steps.length || steps.length > 30) throw stale();
    if (input.timing.choice && !steps.some(t => t.id === input.timing.choice)) throw stale();
    scenarios.unshift({ timing: input.timing, name: input.name, goal: input.goal, target: input.target, days: input.days,
      savedOn: state.today, finish: plan.finish });
  }
  await commit(id, [], [record ? edit(record, { data: { scenarios } }) : add("preference", { scenarios }, { key })]);
  return scenarios;
});
