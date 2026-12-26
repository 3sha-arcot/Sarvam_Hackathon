import type { NextRequest } from "next/server";
import { FeedbackBody } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { add, all, commit } from "@/db/items";
import { getVisitor } from "@/db/session";

/** Something we read wrong. Saved only with a yes, and deleted with the board. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getVisitor(req);
  const { about, words } = FeedbackBody.parse(await req.json());
  if ((await all(id, "feedback")).length >= 20) throw new UserError(429, "Thank you. That's enough for one board.");
  await commit(id, [], [add("feedback", { about, words })]);
  return { ok: true };
});

export const DELETE = (req: NextRequest) => answer(async () => {
  const { id } = await getVisitor(req);
  await commit(id, [], (await all(id, "feedback")).map((f) => ({ do: "drop" as const, kind: "feedback" as const, id: f.id })));
  return { ok: true };
});
