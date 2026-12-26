// Puts what someone said before in order, closest first. No model runs here.
import type { MemoryHit } from "../contracts/extras.ts";
import { plainDigits } from "./languages.ts";

export const MAX_HITS = 5;
/**
 * Below this, the text doesn't answer the question. EmbeddingGemma scores everything high: on 26 December 2026
 * questions about nothing on the board reached 0.67, and the right statements started at 0.70. See evals/memory.ts.
 */
const CLOSE = 0.68;

/** `text` is what we search in: the person, the work and their words. */
export interface Entry extends Omit<MemoryHit, "by"> { text: string }

const STOP = new Set("the a an is was were what did do does who when about of for to in on and or said say promise promised last week ka ki ke ko kya kab ne se hai tha thi".split(" "));
const tokens = (text: string) => new Set(plainDigits(text.toLowerCase()).split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w)));

/** The share of the question's words that are in the text. */
export function wordScore(question: string, text: string): number {
  const asked = tokens(question);
  const there = [...tokens(text)];
  if (asked.size === 0) return 0;
  return [...asked].filter((w) => there.some((t) => t === w || (w.length > 3 && (t.startsWith(w) || w.startsWith(t)) && t.length > 3))).length / asked.size;
}

/** Do two short names look like the same work? One must be inside the other, or they share more than half their words. */
export function alikeNames(a: string, b: string): boolean {
  const [one, two] = [wordScore(a, b), wordScore(b, a)];
  return Math.max(one, two) === 1 || Math.min(one, two) > 0.5;
}

/** Meaning first, then shared words. A newer statement wins only when two are equally close. */
export function rank(entries: Entry[], question: string, close: ((e: Entry) => number) | null): MemoryHit[] {
  return entries.map((e, i) => {
    const words = wordScore(question, e.text);
    const meaning = close?.(e) ?? 0;
    return { e, i, words, meaning, score: close ? 0.75 * meaning + 0.25 * words : words };
  }).filter(({ words, meaning }) => (close ? meaning >= CLOSE || words >= 0.5 : words > 0))
    .toSorted((a, b) => b.score - a.score || b.i - a.i).slice(0, MAX_HITS)
    .map(({ e: { text: _, ...hit }, words, meaning }) => ({ ...hit, by: close && meaning >= words ? "meaning" : "words" }));
}
