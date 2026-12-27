import type { NextRequest } from "next/server";
import { z } from "zod";
import { LANGS, LANGUAGES } from "@/core/languages";
import { pakkuAnswer, topics } from "@/core/pakku";
import { forecast, pathTo } from "@/core/recovery";
import { answer, UserError } from "@/db/errors";
import { spoken, translated } from "@/db/handover";
import { getVisitor } from "@/db/session";
import { getState } from "@/db/state";
import { requireExtras } from "@/db/store";
import { explain } from "@/db/usage";

const Request = z.strictObject({
  id: z.uuid(), lang: z.enum(LANGS), topic: z.enum(topics), expected: z.string().min(1).max(1500),
  estimate: z.strictObject({ target: z.iso.date(), days: z.record(z.uuid(), z.string().regex(/^\d{1,3}$/)) }).nullable(),
});

export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { id, lang, topic, expected, estimate } = Request.parse(await req.json());
  if (!LANGUAGES[lang].voice) throw new UserError(400, "Choose another listening language.");
  const state = await getState(who.sessionId);
  const task = state.tasks.find(t => t.id === id && t.status === "open");
  if (!task) throw new UserError(404, "This task is no longer available.");
  const plan = estimate && forecast(state.today, estimate.target, pathTo(state.tasks, id).steps, estimate.days);
  const text = pakkuAnswer(state, task, topic, plan);
  if ((estimate && !plan) || text !== expected) throw new UserError(409, "The answer changed. Refresh and ask again.");
  try {
    if (lang === "en-IN") return await spoken(who, text, lang);
    const translation = await translated(who, text, "en-IN", lang);
    if (translation.warnings.length) throw new UserError(502, "The translation needs checking. Read the original answer instead.");
    return await spoken(who, translation.text, lang);
  } catch (error) { throw explain(error, "You can still read the answer."); }
});
