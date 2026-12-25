import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer, UserError } from "@/db/errors";
import { getSession } from "@/db/session";
import { draftTask } from "@/understand/draft";
import { transcribe } from "@/understand/transcribe";

const MAX_BYTES = 4_000_000; // about 2 minutes of WAV, and Vercel stops at 4.5 MB

/** Turns typed words, speech or a voice note into a draft. It saves nothing: the user checks it first. */
export const POST = (req: NextRequest) => answer(async () => {
  const { today } = await getSession(req);
  const form = await req.formData().catch(() => { throw new UserError(400, "That couldn't be read."); });
  const saidOn = z.iso.date().parse(form.get("saidOn"));
  if (saidOn > today) throw new UserError(400, "They can't have said that in the future.");

  const audio = form.get("audio");
  let text = String(form.get("text") ?? "").trim();
  if (audio instanceof Blob) {
    if (audio.size > MAX_BYTES) throw new UserError(413, "That recording is too long. Please keep it under 2 minutes.");
    if (audio.size === 0) throw new UserError(400, "That recording is empty. Please try again.");
    text = (await transcribe(audio).catch((err) => {
      console.error("Transcribing failed:", err instanceof Error ? err.message : "unknown error");
      throw new UserError(502, "We couldn't hear that one. Try a shorter clip, or type it instead.");
    })).text;
    if (!text) throw new UserError(422, "We couldn't hear any words. Please try again, or type it.");
  }
  if (!text) throw new UserError(400, "Tell us what they promised.");
  if (text.length > 1000) throw new UserError(400, "That's a bit long. Please keep it to a few sentences.");

  return draftTask(text, saidOn).catch((err) => {
    console.error("Drafting failed:", err instanceof Error ? err.message : "unknown error");
    throw new UserError(502, "We couldn't work that out. Please try again.");
  });
});
