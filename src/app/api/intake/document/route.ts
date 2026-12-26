import type { NextRequest } from "next/server";
import { z } from "zod";
import { field, lang } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { addFile } from "@/db/inbox";
import { startJob } from "@/db/jobs";
import { getVisitor } from "@/db/session";
import { requireExtras } from "@/db/store";

const Fields = z.object({
  what: z.enum(["document", "quotation", "meeting"]), writing: z.enum(["printed", "handwritten", "mixed"]),
  language: lang.nullable(), saidOn: z.iso.date().nullable(), consent: z.literal("yes", "Please confirm that you may share this file."),
});

/** Takes a file and starts reading it. You get a job back at once, and review what it finds later. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const form = await req.formData().catch(() => { throw new UserError(400, "That couldn't be read."); });
  const parsed = Fields.safeParse({
    what: field(form, "what") ?? "document", writing: field(form, "writing") ?? "mixed", language: field(form, "language"),
    saidOn: field(form, "saidOn"), consent: field(form, "consent"),
  });
  if (!parsed.success) throw new UserError(400, parsed.error.issues.find((i) => i.path[0] === "consent")?.message ?? "Something in that request was missing or wrong.");
  const { what, writing, language, saidOn } = parsed.data;
  if (saidOn && saidOn > who.today) throw new UserError(400, "It can't have been written in the future.");
  const file = form.get("file");
  if (!(file instanceof Blob)) throw new UserError(400, "Choose a file first.");
  const source = await addFile(who.sessionId, file, what === "meeting" ? /^audio\/(wav|mpeg|mp4|ogg)$/ : /^(application\/pdf|image\/(png|jpeg))$/, saidOn);
  return startJob(who, {
    kind: what, sourceId: source.id, saidOn, ...(language && { language }), ...(what === "document" && { options: { writing } }),
  });
});
