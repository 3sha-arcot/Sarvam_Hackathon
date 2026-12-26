import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import type { TranslationRequest, TranslationResult } from "../contracts/locales.ts";
import { langByScript, plainDigits, toLang, legacyTag, normalizeLocale, providerCode, translationPath } from "../core/languages.ts";
import { isLive } from "../voice/sarvam.ts";
import { ask, BASE, modelKey, ProviderError } from "./provider.ts";

interface Leg {
  from: string; to: string; model: string; status: "translated";
  inputHash: string; requestId: string | null;
}
export interface Translated { text: string; warnings: string[]; sample: boolean; legs?: Leg[] }

const MAYURA_MAX = 1000; // sarvam-translate takes 2000
export const TRANSLATE_MAX = 2000;
const Answer = z.object({ translated_text: z.string().trim().min(1), target_language_code: z.string().optional(), request_id: z.string().nullish() });

// "Don't touch the sink" must not become "touch the sink". This finds only the plain ways to say no.
const NO_WORDS = /نہیں|نہ |مت |نه |نهٔ|हैन|छैन|नगर्नु|নকৰ|নাই|ᱵᱟᱝ|ꯅꯠꯇꯦ|\b(no|not|none|nothing|nobody|never|cannot|dont|doesnt|wont|cant|without|nahi|nahin|mat|bina)\b|n['’]t\b|नहीं|नही|(?<![\p{L}\p{M}])न(?![\p{L}\p{M}])|मत|बिना|नको|नका|नये|नाही|ಬೇಡ|ಇಲ್ಲ|ಅಲ್ಲ|ಬಾರದು|வேண்டாம்|இல்லை|இல்ல(?![\p{L}\p{M}])|அல்ல|கூடாது|வேண்டா|ாதீங்க|ாதீர்கள்|ாதே|ாது|వద్దు|లేదు|కాదు|కూడదు|కండి|ਨਹੀਂ|ਨਾ|ਬਿਨਾਂ|না|নয়|નહીં|નથી|નહિ|ના|വേണ്ട|ഇല്ല|അല്ല|രുത്|ନାହିଁ|ନୁହେଁ|ନାହି/iu;
const NO = new RegExp(NO_WORDS.source.normalize("NFC"), "iu"); // one letter can be typed in two ways, such as the last one in "নয়"
const saysNo = (text: string) => NO.test(text.normalize("NFC"));
const LOST_NO = "The original says no to something, and we can't see that in the translation.";

const numbers = (text: string) => (plainDigits(text).match(/\d+(?:[.,:]\d+)*/g) ?? []).map((n) => n.replace(/,/g, "")).toSorted();

/** What to check by eye. An empty list means we found nothing, not that the translation is right. */
export function lost(from: string, to: string): string[] {
  const warnings: string[] = [];
  if (numbers(from).join() !== numbers(to).join()) warnings.push("The numbers aren't the same in both. Please check them.");
  if (saysNo(from) && !saysNo(to)) warnings.push(LOST_NO);
  if (/\b(maybe|perhaps|might|could|unless|subject to|depending|if|expected|tentative)\b/i.test(from) &&
    !/\b(maybe|perhaps|might|could|unless|subject to|depending|if|expected|tentative)\b/i.test(to)) {
    warnings.push("Check the condition or uncertainty in the original.");
  }
  if (/[\u202a-\u202e\u2066-\u2069]/u.test(from + to)) warnings.push("Check text direction and order before using this.");
  const ids = (s: string) => s.match(/https?:\/\/[^\s]+|[\w.+-]+@[\w.-]+|#[a-z0-9_-]+/gi) ?? [];
  if (ids(from).join() !== ids(to).join()) warnings.push("Check the links and identifiers against the original.");
  return warnings;
}

/** No regional-language guessing. Only Mayura accepts an automatic source. */
const supports = (lang: Lang, op: "translateConversational" | "transliterate") => {
  const id = normalizeLocale(lang);
  return id && providerCode(id, op);
};

async function leg(input: string, from: Lang | null, to: Lang, mayura: boolean) {
  if (!input.trim() || input.length > (mayura ? MAYURA_MAX : TRANSLATE_MAX)) throw new ProviderError("bad_request", "translate");
  const op = mayura ? "translateConversational" : "translateFormal";
  const source = normalizeLocale(from), target = normalizeLocale(to);
  const sourceCode = source ? providerCode(source, op) : from === null && mayura ? "auto" : null;
  const targetCode = target && providerCode(target, op);
  if (!sourceCode || !targetCode) throw new ProviderError("bad_request", "translate");
  const model = mayura ? "mayura:v1" : "sarvam-translate:v1";
  const result = await ask("translate", `${BASE}/translate`, Answer, {
    headers: modelKey(), timeoutMs: 15_000,
    body: {
      input, source_language_code: sourceCode, target_language_code: targetCode,
      model, mode: mayura ? "modern-colloquial" : "formal",
      numerals_format: "international",
    },
  });
  if (result.target_language_code && normalizeLocale(result.target_language_code) !== target) {
    throw new ProviderError("malformed", "translate");
  }
  const info: Leg = {
    model, from: sourceCode, to: targetCode, status: "translated",
    inputHash: createHash("sha256").update(input).digest("hex"),
    requestId: result.request_id && /^[a-z0-9_-]{1,128}$/i.test(result.request_id) ? result.request_id : null,
  };
  return { text: result.translated_text, info };
}

/** Preserve direct support for existing language pairs. Other Indic pairs go through English. */
async function route(input: string, from: Lang | null, to: Lang, formal = false): Promise<Translated> {
  if (!input || from === to) return { text: input, warnings: [], sample: false };
  if (input.length > TRANSLATE_MAX) throw new ProviderError("bad_request", "translate");
  if (!isLive()) return { text: `[${to}] ${input}`, warnings: [], sample: true };
  const common = supports(to, "translateConversational") && (!from || supports(from, "translateConversational"));
  if (!formal && common && input.length <= MAYURA_MAX) {
    const { text, info } = await leg(input, from, to, true);
    return { text, warnings: lost(input, text), sample: false, legs: [info] };
  }
  const source = from ?? await detect(input);
  if (!source) throw new ProviderError("bad_request", "translate");
  if (source === to) return { text: input, warnings: [], sample: false };
  const start = normalizeLocale(source), end = normalizeLocale(to);
  if (!start || !end) throw new ProviderError("bad_request", "translate");
  const targets = common && from ? [end] : translationPath(start, end);
  let text = input, previous = source;
  const warnings = new Set<string>();
  const legs: Leg[] = [];
  for (const target of targets) {
    const next = toLang(legacyTag(target));
    if (!next) throw new ProviderError("bad_request", "translate");
    const { text: translated, info } = await leg(text, previous, next, false);
    legs.push(info);
    for (const warning of lost(text, translated)) warnings.add(warning);
    text = translated;
    previous = next;
  }
  return { text, warnings: [...warnings], sample: false, legs };
}

export function translate(text: string, from: Lang | null, to: Lang): Promise<Translated> {
  return route(text.trim(), from, to);
}

export async function translateText({ text, from, to }: TranslationRequest): Promise<TranslationResult> {
  const source = toLang(legacyTag(from)), target = toLang(legacyTag(to));
  if (!source || !target) return { ok: false, reason: "unsupported" };
  if (!text.trim() || text.length > TRANSLATE_MAX) return { ok: false, reason: "invalid" };
  try {
    return { ok: true, ...await translate(text, source, target) };
  } catch (err) {
    return { ok: false, reason: err instanceof ProviderError && err.code === "bad_request" ? "invalid" : "unavailable" };
  }
}

/** The same words in Roman letters, for people who speak a language but don't read it. Not a translation. */
export async function inRoman(text: string, from: Lang | null): Promise<string> {
  const input = text.trim().slice(0, 1000);
  if (from && !supports(from, "transliterate")) throw new ProviderError("bad_request", "transliterate");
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
  if (lang === "en-IN" || !supports(lang, "transliterate") || !isLive() || !/[a-z]/i.test(text)) return text;
  const { transliterated_text } = await ask("transliterate", `${BASE}/transliterate`,
    z.object({ transliterated_text: z.string().min(1) }), {
      headers: modelKey(), body: { input: text, source_language_code: lang, target_language_code: lang },
    });
  return transliterated_text.trim();
}

export interface Exact extends Translated { back: string }
/**
 * For instructions that someone will act on. Mayura once turned "don't put it near the sink" into "don't stand near
 * the sink", so this uses the more literal model, and turns the result back so you can check it.
 */
export async function translateExactly(text: string, to: Lang): Promise<Exact> {
  const from = await detect(text);
  if (from === to) return { text, back: "", warnings: [], sample: false };
  if (!isLive()) return { text: `[${to}] ${text}`, back: "", warnings: [], sample: true };
  if (!from) throw new ProviderError("bad_request", "translate");
  const there = await route(await inOwnLetters(text, from), from, to, true);
  const back = await route(there.text, to, from, true);
  const warnings = new Set([...there.warnings, ...back.warnings, ...lost(text, there.text)]);
  // We don't know every way to say no in 23 languages. But a "no" that is still there after coming back wasn't lost.
  warnings.delete(LOST_NO);
  if (saysNo(text) && !saysNo(back.text)) warnings.add(LOST_NO);
  return { ...there, back: back.text, legs: [...(there.legs ?? []), ...(back.legs ?? [])], warnings: [...warnings] };
}
