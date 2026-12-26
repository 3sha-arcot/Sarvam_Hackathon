import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { forDocs, toLang } from "../core/languages.ts";
import { isLive } from "../voice/sarvam.ts";
import { ask, BASE, modelKey } from "./provider.ts";
import { lost } from "./translate.ts";

export interface Dictated { text: string; heard: string; language: Lang | null; warnings: string[]; sample: boolean }

const Answer = z.object({
  transcript: z.string(), text: z.string(), language_code: z.string().nullable(), degraded: z.string().nullable(),
});

const RULES = "Write short, clear instructions that a worker can follow, in the speaker's own language. " +
  "Keep every number, name, place, colour, 'not' and 'maybe' exactly as said. " +
  "Never turn a maybe into a definite plan. Never add a step, a day or a promise that wasn't said.";

/** Something that is not certain, so it must not become a booking. */
const MAYBE = /\b(maybe|perhaps|shayad|might|dekhte|pakka nahi)\b|शायद|ಬಹುಶಃ|ஒருவேளை|బహుశా|হয়তো|કદાચ|ਸ਼ਾਇਦ|ഒരുപക്ഷേ|ହୁଏତ|कदाचित/iu;

/** Turns a messy spoken answer into text you can send. It is a draft: only you can approve it. */
export async function dictate(audio: Blob, about: { question: string; words: string[]; language: Lang | null }): Promise<Dictated> {
  if (!isLive()) return SAMPLE;
  const form = new FormData();
  form.set("file", audio, audio instanceof File ? audio.name : "answer.wav");
  form.set("language_code", about.language ? forDocs(about.language) : "auto");
  form.set("mode", "codemix");
  form.set("model", "dictate-v1");
  form.set("style", JSON.stringify({ preset: "clean", rules: RULES }));
  form.set("context", JSON.stringify({ text: `Someone answers a worker's question: ${about.question}`.slice(0, 2000) }));
  const vocabulary = [...new Set(about.words)].filter((w) => w.length <= 64).slice(0, 20).map((word) => ({ word }));
  if (vocabulary.length) form.set("vocabulary", JSON.stringify(vocabulary));
  const got = await ask("dictate", `${BASE}/v2/dictate`, Answer, { headers: modelKey(), body: form, timeoutMs: 60_000 });
  return {
    text: got.text.trim(), heard: got.transcript.trim(), language: toLang(got.language_code), sample: false,
    warnings: check(got.transcript, got.text, got.degraded !== null),
  };
}

/** Compares the tidy text with what was heard, so a lost "not" doesn't get past you. */
export function check(heard: string, text: string, rough = false): string[] {
  return [
    ...(rough ? ["Sarvam couldn't tidy this up, so these are your words as they were heard."] : []),
    ...lost(heard, text).map((w) => w.replace("in the translation", "in the draft").replace("in both", "as what you said")),
    ...(MAYBE.test(heard) ? ["You said “maybe”. If you want a fixed day, say so here."] : []),
  ];
}

const SAMPLE: Dictated = {
  text: "Fridge ke paas do switch lagaiye. Sink wala mat badaliye. Shayad kal aa sakte hain.",
  heard: "haan toh fridge ke paas do switch, aur sink wala mat badalna, kal maybe aa sakte ho",
  language: "hi-IN", sample: true, warnings: ["You said “maybe”. If you want a fixed day, say so here."],
};
