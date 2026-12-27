// Finds a time in a reminder you type: "tank 20 min", "dawai raat 9 baje", "bill kal 10 baje".
// You always see the time before it is saved. If there is none, it asks.
import { HOUR, MIN } from "./mood";

/** "today at 9:20 pm" */
export function clock(due: number, now: number, lang: string): string {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(due) - midnight(now)) / (24 * HOUR));
  const time = new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(due);
  const day = days < 2 ? new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day") : new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short" }).format(due);
  return `${day}, ${time}`;
}

const NUMBER: Record<string, number> = { aadha: 0.5, aadhe: 0.5, half: 0.5, ek: 1, dedh: 1.5, do: 2, dhai: 2.5, teen: 3, chaar: 4, paanch: 5, das: 10, pandrah: 15, bees: 20, tees: 30 };
const COUNT = `(\\d{1,3}|${Object.keys(NUMBER).join("|")})`;
const AFTER = "(?:\\s+(?:mein|me|main|baad|ke baad|later))?";
const MINUTES = new RegExp(`\\b(?:in\\s+|after\\s+)?${COUNT}\\s*(?:minutes?|mins?|minat|mint)\\b${AFTER}`, "i");
const HOURS = new RegExp(`\\b(?:in\\s+|after\\s+)?${COUNT}\\s*(?:hours?|hrs?|ghante|ghanta|ghanton)\\b${AFTER}`, "i");
const CLOCK = /\b(?:at\s+)?(?:(subah|dopahar|shaam|sham|raat)\s+)?(?:ko\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|baje|bje)\b/i;
const DAY_WORD = /\b(kal|tomorrow|aaj|today)\b/i;

const numberOf = (word: string) => NUMBER[word.toLowerCase()] ?? Number(word);
const tidy = (text: string) => text.replace(/\s+/g, " ").replace(/^[\s,:-]+|[\s,:-]+$/g, "");

export function readWhen(text: string, now: number): { text: string; due: number | null } {
  const later = MINUTES.exec(text) ?? HOURS.exec(text);
  if (later) {
    const unit = MINUTES.test(later[0]) ? MIN : HOUR;
    const n = numberOf(later[1]);
    return { text: tidy(text.replace(later[0], " ")), due: n > 0 ? now + n * unit : null };
  }
  const clock = CLOCK.exec(text);
  if (!clock) return { text: tidy(text), due: null };
  const [all, part, h, m, mark] = clock;
  const hour = Number(h), minute = Number(m ?? 0);
  const rest = text.replace(all, " "), day = DAY_WORD.exec(rest);
  const tomorrow = !!day && /kal|tomorrow/i.test(day[1]);
  const words = tidy(day ? rest.replace(day[0], " ") : rest);
  if (hour > 23 || minute > 59) return { text: words, due: null };
  const at = (hours: number, days = 0) => {
    const d = new Date(now);
    d.setHours(hours, minute, 0, 0);
    d.setDate(d.getDate() + days + (tomorrow ? 1 : 0));
    return d.getTime();
  };
  let hours = [hour];
  if (/^pm$/i.test(mark) || /^(dopahar|shaam|sham)$/i.test(part ?? "")) hours = [hour < 12 ? hour + 12 : hour];
  else if (/^am$/i.test(mark) || /^subah$/i.test(part ?? "")) hours = [hour % 12];
  else if (/^raat$/i.test(part ?? "")) hours = [hour === 12 ? 24 : hour >= 6 && hour < 12 ? hour + 12 : hour];
  else if (hour >= 1 && hour < 12) hours = hour < 7 ? [hour + 12] : [hour, hour + 12]; // "5 baje" is 5 in the evening. "9 baje" is the next 9
  const due = [...hours.map((x) => at(x)), ...(tomorrow || /aaj|today/i.test(day?.[1] ?? "") ? [] : [at(hours[0], 1)])].find((t) => t > now);
  return { text: words, due: due ?? null };
}
