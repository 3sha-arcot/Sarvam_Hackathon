import type { Lang } from "@/contracts/extras";
import { LANGS, LANGUAGES } from "@/core/languages";

/** Each language in its own letters, with its English name. */
export function LangPicker({ label, value, onPick, without, disabled }: {
  label: string; value: Lang; onPick: (lang: Lang) => void; without?: Lang; disabled?: boolean;
}) {
  return (
    <label className="flex flex-col text-sm font-semibold">{label}
      <select className="field mt-1 font-normal" value={value} disabled={disabled} onChange={(e) => onPick(e.target.value as Lang)}>
        {LANGS.filter((l) => l !== without).map((l) => (
          <option key={l} value={l}>{LANGUAGES[l].own}{l === "en-IN" ? "" : ` (${LANGUAGES[l].name})`}</option>
        ))}
      </select>
    </label>
  );
}
