// Finds the moment in a recorded call when someone said a quote, so you can hear it yourself.
import "server-only";
import type { Lang } from "@/contracts/extras";
import { transcribe, type Transcript } from "@/understand/transcribe";
import { readWav, writeWav } from "@/understand/wav";
import { getRecording } from "./sarvam";

const LEAST = 0.6; // the share of the quote's words we must find together
const AROUND = 0.3; // seconds
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "");

/** Where a quote is, in seconds. Null when we aren't sure, because the wrong moment is worse than none. */
export function findMoment(quote: string, words: Transcript["words"]): { start: number; end: number } | null {
  const wanted = quote.split(/\s+/).map(plain).filter(Boolean);
  if (wanted.length === 0) return null;
  let best = { score: 0, start: 0, end: 0 };
  for (let i = 0; i < words.length; i++) {
    const part = words.slice(i, i + wanted.length);
    const said = part.map((w) => plain(w.text));
    const hits = wanted.filter((w, n) => said[n] === w || said[n - 1] === w || said[n + 1] === w);
    const score = hits.length / wanted.length;
    if (score > best.score) best = { score, start: part[0].start, end: part.at(-1)!.end };
  }
  return best.score >= LEAST && best.end > best.start ? { start: best.start, end: best.end } : null;
}

/** Sarvam needs a minute or two after a call. On 26 December 2026 one took about 100 seconds. */
export class NotReady extends Error {}

/** A short WAV with only the contact's side of the call, around the quote. */
export async function clipOf(interactionId: string, quote: string, language: Lang): Promise<Uint8Array<ArrayBuffer> | null> {
  const recording = await getRecording(interactionId, language);
  if (!recording) throw new NotReady();
  const sound = readWav(recording);
  if (!sound) return null;
  const { words } = await transcribe(writeWav(sound), { language, ownLetters: !/^[\x20-\x7e]*$/.test(quote) });
  const moment = findMoment(quote, words);
  if (!moment) return null;
  const at = (seconds: number) => Math.max(0, Math.round(seconds * sound.rate));
  const samples = sound.samples.slice(at(moment.start - AROUND), at(moment.end + AROUND));
  return new Uint8Array(await writeWav({ rate: sound.rate, samples }).arrayBuffer());
}
