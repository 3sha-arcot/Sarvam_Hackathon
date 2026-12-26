import "server-only";
import type { Lang } from "../contracts/extras.ts";
import type { DayMention } from "../contracts/types.ts";
import { capability, normalizeLocale, plainDigits } from "../core/languages.ts";
import { resolveDate } from "../core/dates.ts";
import { dayWords, writtenDates } from "../core/written-days.ts";

export function needsBridge(language: Lang) {
  const id = normalizeLocale(language);
  return !id || !capability(id, "llmDirect").documented || !capability(id, "prismDirect").documented;
}

// A translated date alone is not authority to make a promise.
export function conflicts(original: string, canonical: string, day: DayMention, anchor?: string): boolean {
  const caution = /\b(if|when|unless|subject to|maybe|probably|might|could|depending|expected|tentative|around|approximately|after approval|provided that|hopefully|yesterday|last week)\b|اگر|شاید|यदि|शायद|যদি/iu;
  if (caution.test(canonical) || caution.test(original)) return true;
  const dates = writtenDates(original);
  const digits = plainDigits(original);
  const slash = /\b(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})\b/.exec(digits);
  if (slash && (slash[3].length !== 4 || (+slash[1] <= 12 && +slash[2] <= 12 && +slash[1] !== +slash[2]) || !dates.length)) return true;
  if (dates.length) return dates.length !== 1 || !anchor || resolveDate(day, anchor) !== dates[0];
  const cues = dayWords(original);
  if (cues.length > 1 || cues.some((c) => c.tense !== "future" || c.word !== day.word)) return true;
  if (day.word || day.dayOfMonth !== null || day.inDays !== null) {
    if (!cues.length) return true;
    const target = dayWords(canonical);
    if (target.length !== 1 || target[0].word !== day.word || target[0].tense !== "future") return true;
  }
  return false;
}
