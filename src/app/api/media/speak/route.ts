import type { NextRequest } from "next/server";
import { SpeakBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { approvedText, passedOn, spoken } from "@/db/handover";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain } from "@/db/usage";

/** Your approved answer, translated and read aloud, to pass on yourself. We don't send it to anyone. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { taskId, lang } = SpeakBody.parse(await req.json());
  const s = await getSnapshot(who.sessionId);
  const task = findTask(s, taskId);
  approvedText(task); // stops here if there is no approved answer
  try {
    const { text, back, warnings } = await passedOn(who, task, lang);
    return { audio: await spoken(who, text, lang, { s, id: taskId }), back, warnings };
  } catch (err) {
    throw explain(err, "You can share the text instead.");
  }
});
