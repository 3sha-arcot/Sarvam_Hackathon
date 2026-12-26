import type { NextRequest } from "next/server";
import { z } from "zod";
import { normalizeLocale, toLang } from "@/core/languages";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { requireExtras } from "@/db/store";
import { paid } from "@/db/usage";
import { needsBridge } from "@/understand/bridge";
import { draftTask } from "@/understand/draft";
import { transcribe, type Transcript } from "@/understand/transcribe";
import { detect } from "@/understand/translate";
import { readWav, cutAtPauses } from "@/understand/wav";
import { fileType } from "@/understand/upload";

const MAX_BYTES = 4_000_000; // about 2 minutes of WAV, and Vercel stops at 4.5 MB

/** Turns typed words, speech or a voice note into a draft. The user checks it before saving. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  const form = await req.formData().catch(() => { throw new UserError(400, "That couldn't be read."); });
  const saidOn = z.iso.date().parse(form.get("saidOn"));
  if (saidOn > who.today) throw new UserError(400, "They can't have said that in the future.");

  const selected = z.string().nullable().parse(form.get("language"));
  const explicit = toLang(selected);
  if (selected !== null && selected !== "auto" && !explicit) throw new UserError(400, "Choose a listed language.");
  const audio = form.get("audio");
  let text = z.string().parse(form.get("text") ?? "");
  let heard: Transcript | undefined;
  if (audio instanceof Blob) {
    if (audio.size > MAX_BYTES) throw new UserError(413, "That recording is too long. Please keep it under 2 minutes.");
    if (audio.size === 0) throw new UserError(400, "That recording is empty. Please try again.");
    const listen = () => transcribe(audio, selected ? { language: explicit ?? "auto", ownLetters: true } : {});
    let units = 1;
    if (selected) {
      const type = fileType(new Uint8Array(await audio.slice(0, 32).arrayBuffer()));
      if (!type?.startsWith("audio/") && !(type === "video/webm" && audio.type.startsWith("audio/webm"))) {
        throw new UserError(400, "Please upload an audio recording or type the promise.");
      }
      if (type === "audio/wav") {
        const wav = readWav(await audio.arrayBuffer());
        if (!wav || wav.rate < 1000 || wav.rate > 192000 || !wav.samples.length || wav.samples.length > 120 * wav.rate) {
          throw new UserError(400, "Please send a WAV recording under two minutes.");
        }
        units = cutAtPauses(wav, 29).length;
      }
      requireExtras();
    }
    heard = await (selected ? paid(who, "saaras", units, listen) : listen()).catch((err) => {
      if (err instanceof UserError) throw err;
      throw new UserError(502, "We couldn't hear that one. Try a shorter clip, or type it instead.");
    });
    text = heard.text;
    if (!text.trim()) throw new UserError(422, "We couldn't hear any words. Please try again, or type it.");
  }
  if (!text.trim()) throw new UserError(400, "Tell us what they promised.");
  if (text.length > 1000) throw new UserError(400, "That's a bit long. Please keep it to a few sentences.");

  let language = explicit;
  if (selected === "auto") {
    requireExtras();
    language = heard ? heard.detectedLanguage ?? null : await paid(who, "detect", 1, () => detect(text)).catch((err) => {
      if (err instanceof UserError) throw err;
      return null;
    });
    if (!language || (heard?.confidence != null && heard.confidence < 0.75)) throw new UserError(422, "Choose the language and try again.");
  }
  const draft = () => draftTask(text, saidOn, language ?? undefined);
  const read = () => language && needsBridge(language) ? paid(who, "translate", Math.max(0.1, text.length / 1000), draft) : draft();
  if (selected) requireExtras();
  const result = await (selected ? paid(who, "read", 1, read) : read()).catch((err) => {
    if (err instanceof UserError) throw err;
    throw new UserError(502, "We couldn't work that out. Please try again.");
  });
  const detectedLocale = normalizeLocale(heard?.detectedLanguage);
  if (result.localizedEvidence && detectedLocale) {
    result.localizedEvidence.detectedLocale = detectedLocale;
    result.localizedEvidence.detectedConfidence = heard?.confidence;
    if (explicit && explicit !== heard?.detectedLanguage) {
      result.localizedEvidence.translationState = "needs_review";
      result.due = null;
      result.day = { word: null, tense: "unclear", inDays: null, dayOfMonth: null };
    }
  }
  return result;
});
