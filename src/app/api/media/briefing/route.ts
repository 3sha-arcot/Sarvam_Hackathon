import type { NextRequest } from "next/server";
import { briefFacts, briefText } from "@/core/brief";
import { toAppState } from "@/core/changes";
import { BriefingBody } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { spoken, translated } from "@/db/handover";
import { getVisitor } from "@/db/session";
import { getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain } from "@/db/usage";

/** Today in short, read aloud. Made only when you press Listen, and once for the same words. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { lang } = BriefingBody.parse(await req.json());
  const facts = briefFacts(toAppState(await getSnapshot(who.sessionId)));
  try {
    if (lang === "en-IN" || lang === "hi-IN") return await spoken(who, briefText(facts, lang), lang);
    const { text, warnings } = await translated(who, briefText(facts, "en-IN"), "en-IN", lang);
    if (warnings.length) throw new UserError(502, "The translation changed a number, so we won't read it out. Try Hindi or English.");
    return await spoken(who, text, lang);
  } catch (err) {
    throw explain(err, "You can read it instead.");
  }
});
