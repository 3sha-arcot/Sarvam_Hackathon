import type { NextRequest } from "next/server";
import { LanguageBody, PassOnBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { passedOn, translated } from "@/db/handover";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { detect, inRoman } from "@/understand/translate";

/** Helps you read something. What it returns is never saved as what somebody said. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const body: unknown = await req.json();
  const mine = PassOnBody.safeParse(body); // an answer that someone will act on gets the careful translation
  if (mine.success) {
    const task = findTask(await getSnapshot(who.sessionId), mine.data.taskId);
    return passedOn(who, task, mine.data.to).catch((err) => { throw explain(err, "The original words are still here."); });
  }
  const { text, from, to } = LanguageBody.parse(body);
  try {
    if (to === "detect") return { language: await paid(who, "detect", 1, () => detect(text)) };
    if (to === "roman") return { text: await paid(who, "translate", text.length / 1000, () => inRoman(text, from)), warnings: [], sample: false };
    return await translated(who, text, from, to);
  } catch (err) {
    throw explain(err, "The original words are still here.");
  }
});
