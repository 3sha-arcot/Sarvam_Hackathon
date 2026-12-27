import type { NextRequest } from "next/server";
import { usualWait } from "@/core/waited";
import { answer } from "@/db/errors";
import { all } from "@/db/items";
import { getSession } from "@/db/session";
import { hasExtras } from "@/db/store";

/** How long people usually wait for your answers, from this board's own history. Null when it's too early to say. */
export const GET = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  if (!hasExtras()) return { wait: null };
  const events = await all(id, "event");
  return { wait: usualWait(events.flatMap((e) => (e.taskId ? [{ taskId: e.taskId, type: e.data.type, storyDay: e.data.storyDay }] : []))) };
});
