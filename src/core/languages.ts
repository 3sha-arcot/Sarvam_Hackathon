// What we support in each language, one operation at a time. Checked against Sarvam's docs on 26 December 2026.
// "Supported" here means Sarvam documents it. What we really tested is in docs/enhancements/PRODUCT_EVIDENCE.md.
import type { Lang } from "../contracts/extras.ts";
import { LOCALES, type LocaleId, type LanguageCapability, type LocaleContext } from "../contracts/locales.ts";

interface Language { name: string; own: string; script: RegExp; voice: string | null }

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
  "as-IN": { name: "Assamese", own: "অসমীয়া", script: /\p{Script=Bengali}/u, voice: null },
  "ur-IN": { name: "Urdu", own: "اردو", script: /\p{Script=Arabic}/u, voice: null },
  "ne-IN": { name: "Nepali", own: "नेपाली", script: /\p{Script=Devanagari}/u, voice: null },
  "kok-IN": { name: "Konkani", own: "कोंकणी", script: /\p{Script=Devanagari}/u, voice: null },
  "ks-IN": { name: "Kashmiri", own: "کٲشُر", script: /\p{Script=Arabic}/u, voice: null },
  "sd-IN": { name: "Sindhi", own: "سنڌي", script: /\p{Script=Arabic}/u, voice: null },
  "sa-IN": { name: "Sanskrit", own: "संस्कृतम्", script: /\p{Script=Devanagari}/u, voice: null },
  "sat-IN": { name: "Santali", own: "ᱥᱟᱱᱛᱟᱲᱤ", script: /\p{Script=Ol_Chiki}/u, voice: null },
  "mni-IN": { name: "Manipuri", own: "ꯃꯤꯇꯩꯂꯣꯟ", script: /\p{Script=Meetei_Mayek}/u, voice: null },
  "brx-IN": { name: "Bodo", own: "बड़ो", script: /\p{Script=Devanagari}/u, voice: null },
  "mai-IN": { name: "Maithili", own: "मैथिली", script: /\p{Script=Devanagari}/u, voice: null },
  "doi-IN": { name: "Dogri", own: "डोगरी", script: /\p{Script=Devanagari}/u, voice: null },
};
export const LANGS = Object.keys(LANGUAGES) as [Lang, ...Lang[]];
export const isLang = (s: unknown): s is Lang => typeof s === "string" && Object.hasOwn(LANGUAGES, s);

/** Odia is "od-IN" for speech, voices and text translation, and "or-IN" for these three. */
export const forDocs = (lang: Lang) => (lang === "od-IN" ? "or-IN" : lang);
/** Reads either spelling. Anything we don't support is null, never a guess. */
export function toLang(code: string | null | undefined): Lang | null {
  const id = normalizeLocale(code);
  const fixed = id && legacyTag(id);
  return isLang(fixed) ? fixed : null;
}

/** The language of some text, only when its letters leave one choice. Hindi and Marathi share theirs. */
export function langByScript(text: string): Lang | null {
  // Script variants also overlap: Meitei can use Bengali, Sindhi and Kashmiri can use Devanagari.
  const found = LANGS.filter((l) => l !== "en-IN" && LANGUAGES[l].script.test(text));
  return found.length === 1 ? found[0] : null;
}

// Unicode decimal zeroes for the supported scripts. Leave unrelated digits intact.
const zeroes = [0x0660, 0x06f0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6,
  0x0c66, 0x0ce6, 0x0d66, 0x1c50, 0xabf0, 0x114d0, 0xff10];
export const plainDigits = (text: string) => text.replace(/\p{Nd}/gu, (digit) => {
  const point = digit.codePointAt(0)!;
  const zero = zeroes.find((start) => point >= start && point < start + 10);
  return zero === undefined ? digit : String(point - zero);
});

export function normalizeLocale(value: unknown): LocaleId | null {
  if (typeof value !== "string") return null;
  const match = /^([a-z]{2,3})(?:[-_]in)?$/i.exec(value.trim());
  const id = match?.[1].toLowerCase();
  return id === "od" ? "or" : LOCALES.find((l) => l === id) ?? null;
}

export const localeTag = (id: LocaleId) => `${id}-IN` as const;
export const legacyTag = (id: LocaleId) => id === "or" ? "od-IN" : localeTag(id);
export const direction = (id: LocaleId, script?: string) =>
  script === "Arab" || (!script && (id === "ur" || id === "ks" || id === "sd")) ? "rtl" : "ltr";

export function getLocaleContext(session: Partial<LocaleContext>, overrides: Partial<LocaleContext> = {}): LocaleContext {
  const selected = { ...session, ...overrides };
  return {
    uiLocale: normalizeLocale(selected.uiLocale) ?? "en",
    inputLocale: normalizeLocale(selected.inputLocale) ?? "auto",
    contactLocale: normalizeLocale(selected.contactLocale) ?? undefined,
    replyLocale: normalizeLocale(selected.replyLocale) ?? undefined,
    scriptPreference: selected.scriptPreference,
  };
}

// Operations that use a prompt or a configured agent never receive an invented language code.
const routing = {
  sttRest: "all", sttBatch: "all", sttLegacy: "all", sttRealtime: "all", dictate: "all",
  translateFormal: "all", translateConversational: "common", transliterate: "common",
  identifyText: "unknown", documentParse: "all", documentExtract: "all",
  documentDigitize: "all", documentTranslate: "all", tts: "common",
  voiceAgent: "extended", dubbing: "extended", voiceClone: "extended",
  llmDirect: "common", prismDirect: "common",
} as const;
export type LanguageOperation = keyof typeof routing;
export const OPERATIONS = Object.keys(routing) as LanguageOperation[];

export function capability(id: LocaleId, op: LanguageOperation): LanguageCapability {
  const valid = LOCALES.includes(id) && Object.hasOwn(routing, op);
  const group = valid ? routing[op] : "unknown";
  const common = valid && LANGUAGES[legacyTag(id) as Lang].voice !== null;
  const documented = group === "all" || (group === "common" && common) ||
    (group === "extended" && (common || id === "as"));
  if (documented) return { documented, availability: "unverified", mode: "native",
    reasonKey: op === "voiceAgent" ? "requires_config" : "unverified" };
  const bridge = op === "llmDirect" || op === "prismDirect" || op === "translateConversational";
  const text = op === "tts" || op === "voiceAgent" || op === "dubbing";
  return { documented, availability: "unavailable", reasonKey: "unsupported",
    mode: !valid ? "unsupported" : bridge ? "translation_bridge" : text ? "text_fallback" : "unsupported" };
}

export function providerCode(id: LocaleId, op: LanguageOperation): string | null {
  if (!capability(id, op).documented || ["llmDirect", "prismDirect", "voiceAgent"].includes(op)) return null;
  if (["sttRealtime", "dictate", "dubbing", "documentTranslate", "documentParse", "documentExtract"].includes(op)) {
    return localeTag(id);
  }
  return legacyTag(id);
}

export function translationPath(from: LocaleId, to: LocaleId): LocaleId[] {
  if (from === to) return [];
  return from === "en" || to === "en" ? [to] : ["en", to];
}
