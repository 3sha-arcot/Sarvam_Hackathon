// What we support in each language, one operation at a time. Checked against Sarvam's docs on 26 December 2026.
// "Supported" here means Sarvam documents it. What we really tested is in docs/enhancements/PRODUCT_EVIDENCE.md.
import type { Lang } from "../contracts/extras.ts";

interface Language { name: string; own: string; script: RegExp; voice: string }

/** `voice` is a Bulbul v4 Flash speaker made for that language. */
export const LANGUAGES: Record<Lang, Language> = {
  "hi-IN": { name: "Hindi", own: "हिन्दी", script: /\p{Script=Devanagari}/u, voice: "kavya_hi_conversational" },
  "en-IN": { name: "English", own: "English", script: /[a-z]/i, voice: "simran_en_conversation" },
  "kn-IN": { name: "Kannada", own: "ಕನ್ನಡ", script: /\p{Script=Kannada}/u, voice: "chaitra_kn_conversation" },
  "ta-IN": { name: "Tamil", own: "தமிழ்", script: /\p{Script=Tamil}/u, voice: "nila_ta_customer" },
  "te-IN": { name: "Telugu", own: "తెలుగు", script: /\p{Script=Telugu}/u, voice: "pooja_te_conversation" },
  "mr-IN": { name: "Marathi", own: "मराठी", script: /\p{Script=Devanagari}/u, voice: "ishita_mr_conversational" },
  "pa-IN": { name: "Punjabi", own: "ਪੰਜਾਬੀ", script: /\p{Script=Gurmukhi}/u, voice: "anand_pa_conversation" },
  "bn-IN": { name: "Bengali", own: "বাংলা", script: /\p{Script=Bengali}/u, voice: "roopa_bn_conversational" },
  "gu-IN": { name: "Gujarati", own: "ગુજરાતી", script: /\p{Script=Gujarati}/u, voice: "pooja_gu_conversational" },
  "ml-IN": { name: "Malayalam", own: "മലയാളം", script: /\p{Script=Malayalam}/u, voice: "anagha_ml_companion" },
  "od-IN": { name: "Odia", own: "ଓଡ଼ିଆ", script: /\p{Script=Oriya}/u, voice: "snigdha_or_customer" },
};
export const LANGS = Object.keys(LANGUAGES) as [Lang, ...Lang[]];
export const isLang = (s: unknown): s is Lang => typeof s === "string" && s in LANGUAGES;

/** Odia is "od-IN" for speech, voices and text translation, and "or-IN" for these three. */
export const forDocs = (lang: Lang) => (lang === "od-IN" ? "or-IN" : lang);
/** Reads either spelling. Anything we don't support is null, never a guess. */
export function toLang(code: string | null | undefined): Lang | null {
  const fixed = code === "or-IN" ? "od-IN" : code;
  return isLang(fixed) ? fixed : null;
}

/** The language of some text, only when its letters leave one choice. Hindi and Marathi share theirs. */
export function langByScript(text: string): Lang | null {
  const found = LANGS.filter((l) => l !== "en-IN" && l !== "mr-IN" && LANGUAGES[l].script.test(text));
  return found.length === 1 && found[0] !== "hi-IN" ? found[0] : null;
}

/** 0 to 9, whichever digits were used. "२८" becomes "28". */
export const plainDigits = (text: string) => text.replace(/\p{Nd}/gu, (d) => {
  const code = d.codePointAt(0)!;
  if (code < 128) return d;
  // Every script keeps its ten digits together, and each of ours starts at a multiple of 16, plus 6.
  return String((code - 6) % 16);
});
