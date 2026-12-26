import type { NextRequest } from "next/server";
import { ManyBody } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { addText, candidateWrites, readInbox } from "@/db/inbox";
import { all, commit } from "@/db/items";
import { getVisitor } from "@/db/session";
import { getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { findMany } from "@/understand/multi-draft";

/** Finds every promise in a pasted chat. Nothing becomes a task until you check it. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { text, saidOn } = ManyBody.parse(await req.json());
  if (saidOn && saidOn > who.today) throw new UserError(400, "They can't have said that in the future.");
  const source = await addText(who.sessionId, text, saidOn);
  if (!(await all(who.sessionId, "candidate")).some((c) => c.data.sourceId === source.id)) {
    const lines = text.split("\n").map((l) => ({ text: l.trim(), page: null, box: null }));
    const { found } = await paid(who, "read", 1 + text.length / 1000, () => findMany(lines, saidOn, who.today))
      .catch((err) => { throw explain(err, "You can add the promises one at a time."); });
    if (found.length === 0) throw new UserError(422, "We couldn't find a promise in there. Try adding it on its own.");
    await commit(who.sessionId, [], await candidateWrites(who, await getSnapshot(who.sessionId), source.id, found));
  }
  return readInbox(who.sessionId);
});
