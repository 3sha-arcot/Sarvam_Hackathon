import type { NextRequest } from "next/server";
import { TranslateDocumentBody } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { approvedText } from "@/db/handover";
import { hash, one } from "@/db/items";
import { startJob } from "@/db/jobs";
import { getVisitor } from "@/db/session";
import { findTask, getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";
import { detect } from "@/understand/translate";

/** Translates your approved handover, or a PDF from the inbox, into one language, and keeps its layout. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const body = TranslateDocumentBody.parse(await req.json());
  if ("taskId" in body) {
    const task = findTask(await getSnapshot(who.sessionId), body.taskId);
    const text = approvedText(task);
    const from = await detect(task.answer!).catch(() => null) ?? "hi-IN";
    if (from === body.to) throw new UserError(409, "It's already in that language.");
    return startJob(who, { kind: "translate_document", taskId: body.taskId, language: body.to, options: { from, about: await hash(text) } });
  }
  const source = await one(who.sessionId, "source", body.sourceId);
  if (source.data.mime !== "application/pdf") throw new UserError(415, "Only a PDF can be translated with its layout.");
  if (body.from === body.to) throw new UserError(409, "It's already in that language.");
  return startJob(who, { kind: "translate_document", sourceId: source.id, language: body.to, options: { from: body.from } });
});
