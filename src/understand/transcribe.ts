import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { isLive } from "../voice/sarvam.ts";
import { FAKE_TRANSCRIPT } from "./fake.ts";
import { sarvam } from "./sarvam.ts";
import { cutAtPauses, readWav, writeWav } from "./wav.ts";

export interface Transcript { text: string; words: { text: string; start: number; end: number }[] }

const MAX_SECONDS = 29; // Saaras accepts up to 30

const Heard = z.object({
  transcript: z.string(),
  words: z.array(z.object({
    text: z.string(), start: z.number().nullable(), end: z.number().nullable(),
  })).nullish(),
});

/** Roman letters unless you ask for the language's own. */
export interface Listen { language?: Lang; ownLetters?: boolean }

async function piece(audio: Blob, name: string, offset: number, { language = "hi-IN", ownLetters }: Listen): Promise<Transcript> {
  const form = new FormData();
  form.set("file", audio, name);
  form.set("model", "saaras:v4");
  form.set("mode", ownLetters ? "transcribe" : "translit"); // Roman letters, like the rest of the app
  form.set("language_code", language);
  form.set("timestamp_granularity", "word");
  const { transcript, words } = Heard.parse(await sarvam("/speech-to-text", form));
  let last = 0; // Saaras can't always time a word, so give it the time of its neighbour
  return {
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
  const parts = await Promise.all(cutAtPauses(sound, MAX_SECONDS).map(([from, to]) =>
    piece(writeWav({ rate: sound.rate, samples: sound.samples.subarray(from, to) }), "audio.wav", from / sound.rate, how)));
  return {
    text: parts.map((p) => p.text).filter(Boolean).join(" "),
    words: parts.flatMap((p) => p.words),
  };
}
