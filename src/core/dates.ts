import type { DayMention } from "../contracts/types.ts";

export const WEEKDAYS = ["ravivaar", "somvaar", "mangalvaar", "budhvaar",
  "guruvaar", "shukravaar", "shanivaar"];

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** `anchor` is the day the words were SAID. Returns null when the agent must ask. */
export function resolveDate(day: DayMention, anchor: string): string | null {
  const given = [day.word, day.inDays, day.dayOfMonth].filter((x) => x !== null);
  if (given.length !== 1) return null; // nothing said, or two different answers

  if (day.inDays !== null) {
    const ok = Number.isInteger(day.inDays) && day.inDays >= 0 && day.inDays <= 60;
    return ok && day.tense === "future" ? addDays(anchor, day.inDays) : null;
  }
  if (day.dayOfMonth !== null) {
    if (day.tense !== "future") return null;
    for (let n = 0; n <= 31; n++) { // the next time this date comes round
      const iso = addDays(anchor, n);
      if (Number(iso.slice(8)) === day.dayOfMonth) return iso;
    }
    return null;
  }

  const w = day.word!.toLowerCase().trim();
  if (w === "aaj") return anchor;
  if (w === "kal" || w === "parso") {
    if (day.tense === "unclear") return null; // never guess
    const n = w === "kal" ? 1 : 2;
    return addDays(anchor, day.tense === "future" ? n : -n);
  }
  const target = WEEKDAYS.indexOf(w);
  if (target >= 0 && day.tense === "future") {
    const today = new Date(anchor + "T00:00:00Z").getUTCDay();
    return addDays(anchor, (target - today + 7) % 7 || 7);
  }
  return null;
}
