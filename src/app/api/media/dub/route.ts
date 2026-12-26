import type { NextRequest } from "next/server";
import { z } from "zod";
import { field, lang } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { approvedText } from "@/db/handover";
import { addFile } from "@/db/inbox";
import { startJob } from "@/db/jobs";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";

const Fields = z.object({ taskId: z.uuid(), from: lang, to: lang, seconds: z.coerce.number().min(1).max(31) });

/** A short clip of you showing what you mean, dubbed into one language with a ready-made voice. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const form = await req.formData().catch(() => { throw new UserError(400, "That couldn't be read."); });
  if (field(form, "consent") !== "yes") throw new UserError(400, "Please confirm that everyone who speaks in it agrees.");
  const parsed = Fields.safeParse({ taskId: field(form, "taskId"), from: field(form, "from"), to: field(form, "to"), seconds: field(form, "seconds") });
  if (!parsed.success) throw new UserError(400, "Please choose the languages, and keep the clip between 1 and 30 seconds.");
  const { taskId, from, to } = parsed.data;
  if (from === to) throw new UserError(409, "Choose a different language to dub into.");
  approvedText(findTask(await getSnapshot(who.sessionId), taskId)); // the words you approved are what counts, not the video
  const file = form.get("file");
  if (!(file instanceof Blob)) throw new UserError(400, "Record or choose a clip first.");
  const source = await addFile(who.sessionId, file, /^(video\/(mp4|webm)|audio\/(wav|mpeg|mp4))$/, null);
  return startJob(who, { kind: "dub", sourceId: source.id, taskId, language: to, options: { from } });
});
