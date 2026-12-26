import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { normalizeLocale, providerCode, toLang } from "../core/languages.ts";
import { ProviderError } from "./provider.ts";
import { isLive } from "../voice/sarvam.ts";
import { FAKE_TRANSCRIPT } from "./fake.ts";
import { sarvam } from "./sarvam.ts";
import { cutAtPauses, readWav, writeWav } from "./wav.ts";

export interface Transcript { detectedLanguage?: Lang; confidence?: number; text: string; words: { text: string; start: number; end: number }[] }

const MAX_SECONDS = 29; // Saaras accepts up to 30

const Heard = z.object({
  transcript: z.string(),
  language_code: z.string().nullish(), language_probability: z.number().min(0).max(1).nullish(),
  words: z.array(z.object({
    text: z.string(), start: z.number().nullable(), end: z.number().nullable(),
  })).nullish(),
});

/** Roman letters unless you ask for the language's own. */
export interface Listen { language?: Lang | "auto"; ownLetters?: boolean }

async function piece(audio: Blob, name: string, offset: number, { language = "hi-IN", ownLetters }: Listen): Promise<Transcript> {
  const form = new FormData();
  form.set("file", audio, name);
  form.set("model", "saaras:v4");
  form.set("mode", ownLetters ? "transcribe" : "translit"); // Roman letters, like the rest of the app
  const id = normalizeLocale(language);
  const code = language === "auto" ? "unknown" : id && providerCode(id, "sttRest");
  if (!code) throw new ProviderError("bad_request", "speech-to-text");
  form.set("language_code", code);
  form.set("timestamp_granularity", "word");
  const { transcript, words, language_code, language_probability } = Heard.parse(await sarvam("/speech-to-text", form));
  const detectedLanguage = toLang(language_code);
  let last = 0; // Saaras can't always time a word, so give it the time of its neighbour
  return {
    ...(detectedLanguage && { detectedLanguage }),
    ...(detectedLanguage && language_probability != null && { confidence: language_probability }),
    text: transcript.trim(),
    words: (words ?? []).map((w) => {
      const start = w.start ?? last;
      last = w.end ?? start;
      return { text: w.text, start: offset + start, end: offset + last };
    }),
  };
}

/**
 * Turns speech into words. A WAV can be any length. Anything else must be under 30 seconds,
 * because we can't cut it here, so the browser should send WAV.
 */
export async function transcribe(audio: Blob, how: Listen = {}): Promise<Transcript> {
  if (!isLive()) return FAKE_TRANSCRIPT;
  const sound = readWav(await audio.arrayBuffer());
  if (!sound) return piece(audio, audio instanceof File ? audio.name : "audio", 0, how);
  if (sound.rate < 1000 || sound.rate > 192000 || !sound.samples.length || sound.samples.length > 120 * sound.rate) {
    throw new ProviderError("bad_request", "speech-to-text");
  }
  const parts: Transcript[] = [];
  for (const [from, to] of cutAtPauses(sound, MAX_SECONDS)) {
    const clip = writeWav({ rate: sound.rate, samples: sound.samples.subarray(from, to) });
    parts.push(await piece(clip, "audio.wav", from / sound.rate, how));
  }
  // Never fabricate a single language or confidence across mixed-language clips.
  if (parts.length === 1) return parts[0];
  const detectedLanguage = parts[0].detectedLanguage;
  return {
    ...(detectedLanguage && parts.every((p) => p.detectedLanguage === detectedLanguage) && { detectedLanguage }),
    text: parts.map((p) => p.text).filter(Boolean).join(" "),
    words: parts.flatMap((p) => p.words),
  };
}
