import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { langByScript, plainDigits, toLang } from "../core/languages.ts";
import { isLive } from "../voice/sarvam.ts";
import { ask, BASE, modelKey, ProviderError } from "./provider.ts";

export interface Translated { text: string; warnings: string[]; sample: boolean }

const MAYURA_MAX = 1000; // sarvam-translate takes 2000
export const TRANSLATE_MAX = 2000;
const Answer = z.object({ translated_text: z.string().min(1) });

// "Don't touch the sink" must not become "touch the sink". This finds only the plain ways to say no.
const NO = /\b(no|not|never|don'?t|doesn'?t|won'?t|can'?t|without|nahi|nahin|mat|bina)\b|नहीं|नही|मत|बिना|नको|नका|नये|नाही|ಬೇಡ|ಇಲ್ಲ|ಅಲ್ಲ|ಬಾರದು|வேண்டாம்|இல்லை|அல்ல|கூடாது|வேண்டா|ாதீங்க|ாதீர்கள்|ாதே|ாது|వద్దు|లేదు|కాదు|కూడదు|కండి|ਨਹੀਂ|ਨਾ|ਬਿਨਾਂ|না|নয়|નહીં|નથી|નહિ|ના|വേണ്ട|ഇല്ല|അല്ല|രുത്|ନାହିଁ|ନୁହେଁ|ନାହି/iu;

const numbers = (text: string) => (plainDigits(text).match(/\d+(?:[.,:]\d+)*/g) ?? []).map((n) => n.replace(/,/g, "")).toSorted();

/** What to check by eye. An empty list means we found nothing, not that the translation is right. */
export function lost(from: string, to: string): string[] {
  const warnings: string[] = [];
  if (numbers(from).join() !== numbers(to).join()) warnings.push("The numbers aren't the same in both. Please check them.");
  if (NO.test(from) && !NO.test(to)) warnings.push("The original says no to something, and we can't see that in the translation.");
  return warnings;
}

/**
 * For reading and sharing only. Decisions and quotes always use the original words.
 * Mayura writes the way people talk. Longer text goes to sarvam-translate.
 */
export async function translate(text: string, from: Lang | null, to: Lang): Promise<Translated> {
  const input = text.trim();
  if (!input || from === to) return { text: input, warnings: [], sample: false };
  if (input.length > TRANSLATE_MAX) throw new ProviderError("bad_request", "translate");
  if (!isLive()) return { text: `[${to}] ${input}`, warnings: [], sample: true };
  const mayura = input.length <= MAYURA_MAX;
  const { translated_text } = await ask("translate", `${BASE}/translate`, Answer, {
    headers: modelKey(), timeoutMs: 15_000,
    body: {
      input, source_language_code: from ?? "auto", target_language_code: to,
      model: mayura ? "mayura:v1" : "sarvam-translate:v1", mode: mayura ? "modern-colloquial" : "formal",
      numerals_format: "international",
    },
  });
  return { text: translated_text.trim(), warnings: lost(input, translated_text), sample: false };
}

/** The same words in Roman letters, for people who speak a language but don't read it. Not a translation. */
export async function inRoman(text: string, from: Lang | null): Promise<string> {
  const input = text.trim().slice(0, 1000);
  if (!isLive() || !input) return input;
  const { transliterated_text } = await ask("transliterate", `${BASE}/transliterate`,
    z.object({ transliterated_text: z.string().min(1) }), {
      headers: modelKey(), body: { input, source_language_code: from ?? "auto", target_language_code: "en-IN" },
    });
  return transliterated_text.trim();
}

/** The language of some text. Null when it's too short, mixed, or one we don't support. We never guess. */
export async function detect(text: string): Promise<Lang | null> {
  const input = text.trim().slice(0, 1000);
  const sure = langByScript(input);
  if (sure) return sure; // the letters already say it, so there's nothing to pay for
  if (input.split(/\s+/).length < 3 || !isLive()) return null;
  const { language_code } = await ask("text-lid", `${BASE}/text-lid`, z.object({ language_code: z.string().nullable() }), {
    headers: modelKey(), body: { input },
  });
  return toLang(language_code);
}

/** Hindi typed as "Fridge ke paas" in its own letters. Sarvam gets instructions wrong, or finds no text, in Roman ones. */
export async function inOwnLetters(text: string, lang: Lang): Promise<string> {
  if (lang === "en-IN" || !isLive() || !/[a-z]/i.test(text)) return text;
  const { transliterated_text } = await ask("transliterate", `${BASE}/transliterate`,
    z.object({ transliterated_text: z.string().min(1) }), {
      headers: modelKey(), body: { input: text, source_language_code: lang, target_language_code: lang },
    });
  return transliterated_text.trim();
}

const formal = async (input: string, from: Lang, to: Lang) => (await ask("translate", `${BASE}/translate`, Answer, {
  headers: modelKey(), timeoutMs: 15_000,
  body: { input, source_language_code: from, target_language_code: to, model: "sarvam-translate:v1", mode: "formal", numerals_format: "international" },
})).translated_text.trim();

export interface Exact extends Translated { back: string }
/**
 * For instructions that someone will act on. Mayura once turned "don't put it near the sink" into "don't stand near
 * the sink", so this uses the more literal model, and turns the result back so you can check it.
 */
export async function translateExactly(text: string, to: Lang): Promise<Exact> {
  const from = await detect(text).catch(() => null) ?? "hi-IN";
  if (from === to) return { text, back: "", warnings: [], sample: false };
  if (!isLive()) return { text: `[${to}] ${text}`, back: "", warnings: [], sample: true };
  const there = await formal(await inOwnLetters(text, from), from, to);
  const back = await formal(there, to, from).catch(() => "");
  return { text: there, back, warnings: lost(text, there), sample: false };
}
