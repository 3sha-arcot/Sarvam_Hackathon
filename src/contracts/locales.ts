/** Base IDs belong to the app. Only the provider boundary knows about od-IN. */
export const INDIAN_LOCALES = [
  "hi", "bn", "gu", "kn", "ml", "mr", "or", "pa", "ta", "te", "as",
  "ur", "ne", "kok", "ks", "sd", "sa", "sat", "mni", "brx", "mai", "doi",
] as const;
export type IndianLocale = typeof INDIAN_LOCALES[number];
export const LOCALES = [...INDIAN_LOCALES, "en"] as const;
export type LocaleId = typeof LOCALES[number];
export type LanguageSelection = LocaleId | "auto";

export interface LocaleContext {
  uiLocale: LocaleId;
  inputLocale: LanguageSelection;
  contactLocale?: LocaleId;
  replyLocale?: LocaleId;
  scriptPreference?: string;
}

export interface LocalizedEvidence {
  readonly sourceId: string;
  readonly originalText: string;
  readonly originalLocale: LocaleId | null;
  detectedLocale?: LocaleId;
  detectedConfidence?: number;
  originalSpan?: { start: number; end: number };
  canonicalText?: string;
  canonicalLocale?: "en";
  translationState: "none" | "pending" | "translated" | "needs_review" | "failed";
  translationModel?: string;
}

export interface LanguageCapability {
  documented: boolean;
  availability: "verified" | "unverified" | "unavailable";
  mode: "native" | "translation_bridge" | "text_fallback" | "unsupported";
  reasonKey?: "unsupported" | "unverified" | "requires_config";
}

export type TranslationRequest = { text: string; from: LocaleId; to: LocaleId };
export type TranslationResult =
  | { ok: true; text: string; warnings: string[]; sample: boolean }
  | { ok: false; reason: "unsupported" | "unavailable" | "invalid" | "review" };
