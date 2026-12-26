import type { Lang } from "@/contracts/extras";
import { LANGS, LANGUAGES, direction, normalizeLocale, capability } from "@/core/languages";
import { htmlLanguage } from "./messages";

/** A native picker keeps keyboard navigation and system screen readers. */
export function LangPicker({ label, value, onPick, without, disabled, operation }: {
  label: string; value: Lang; onPick: (lang: Lang) => void; without?: Lang; disabled?: boolean;
  operation?: "tts" | "dubbing";
}) {
  return (
    <label className="flex min-w-0 flex-col text-sm font-semibold">{label}
      <select className="field mt-1 min-w-0 max-w-full font-normal" value={value} disabled={disabled} onChange={(e) => onPick(e.target.value as Lang)}>
        {LANGS.filter((l) => l !== without && (!operation || capability(normalizeLocale(l)!, operation).documented)).map((l) => (
          <option lang={htmlLanguage(l)} dir={direction(normalizeLocale(l)!)} key={l} value={l}>
            {LANGUAGES[l].own}{l === "en-IN" ? "" : ` (${LANGUAGES[l].name})`}
          </option>
        ))}
      </select>
    </label>
  );
}
