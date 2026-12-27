import type { Lang } from "@/contracts/extras";
import { LANGS, LANGUAGES, direction, normalizeLocale, capability } from "@/core/languages";
import { htmlLanguage } from "./messages";

/** A real select, so the keyboard, screen readers and phones work as usual. The styling is in globals.css. */
export function LangPicker({ label, value, onPick, without, disabled, operation, compact = false }: {
  label: string; value: Lang; onPick: (lang: Lang) => void; without?: Lang; disabled?: boolean;
  operation?: "tts" | "dubbing";
  /** For the top of the page: no visible label, and no box until you point at it. */
  compact?: boolean;
}) {
  return (
    <label className={`flex min-w-0 text-sm font-semibold ${compact ? "" : "flex-col"}`}><span className={compact ? "sr-only" : ""}>{label}</span>
      <span className={compact ? "lang-fit names" : "contents"} data-now={compact ? LANGUAGES[value].own : undefined}>
        <select className={compact ? "names lang text-base" : "names field mt-1 min-w-0 max-w-full font-normal"} value={value} disabled={disabled} onChange={(e) => onPick(e.target.value as Lang)}>
          {LANGS.filter((l) => l !== without && (!operation || capability(normalizeLocale(l)!, operation).documented)).map((l) => (
            <option lang={htmlLanguage(l)} dir={direction(normalizeLocale(l)!)} key={l} value={l}>
              {LANGUAGES[l].own}{l === "en-IN" || (compact && l === value) ? "" : ` (${LANGUAGES[l].name})`}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}
