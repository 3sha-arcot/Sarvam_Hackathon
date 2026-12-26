// Stand-ins for when SARVAM_FAKE is on. They match a few words and understand nothing,
// so the app can be built and demoed offline without spending credits. Never report them as results.
import type { DayMention, Reply, StuckWith, Turn, Understanding } from "../contracts/types.ts";
import { asksToStop } from "../core/call-words.ts";
import { dayWords } from "../core/written-days.ts";
import { NO_DAY } from "./day.ts";
import { contactLines } from "./quote.ts";

const WEEKDAYS: [RegExp, NonNullable<DayMention["word"]>][] = [
  [/parso|day after tomorrow/i, "parso"], [/\bkal\b|tomorrow/i, "kal"], [/\baaj\b|today/i, "aaj"],
  [/ravi?vaar|itvaar|sunday/i, "ravivaar"], [/som ?v?w?aar|monday/i, "somvaar"],
  [/mangal|tuesday/i, "mangalvaar"], [/budh|wednesday/i, "budhvaar"], [/guru?v|thursday/i, "guruvaar"],
  [/shukr|friday/i, "shukravaar"], [/shani|saturday/i, "shanivaar"],
];

function fakeDay(text: string): DayMention {
  const date = /\b(\d{1,2}) ?(tarikh|tareekh)/i.exec(text);
  if (date) return { ...NO_DAY, dayOfMonth: Number(date[1]), tense: "future" };
  const days = /\b(\d{1,2}|do|teen) din/i.exec(text);
  if (days) return { ...NO_DAY, inDays: { do: 2, teen: 3 }[days[1].toLowerCase()] ?? Number(days[1]), tense: "future" };
  const word = WEEKDAYS.find(([pattern]) => pattern.test(text))?.[1];
  if (word) return { ...NO_DAY, word, tense: /\b(tha|thi|diya|gaya)\b/i.test(text) ? "past" : "future" };
  const [other] = dayWords(text); // other scripts
  return other ? { ...NO_DAY, word: other.word, tense: other.tense } : NO_DAY;
}

const BLOCKERS: [RegExp, StuckWith, string, string | null, string | null][] = [
  [/switch|handle|design|batay|pasand/i, "customer", "Switch positions", null, "Switch kahan lagane hain?"],
  [/wiring|electrician|bijli/i, "another_worker", "Wiring", "Electrician", null],
  [/part|maal|saaman|company|delivery|kapda/i, "supplier", "Delivery", null, null],
];

export function fakeUnderstand(turns: Turn[]): Understanding {
  const lines = contactLines(turns);
  const all = lines.join(" ");
  const stuck = /nahi|nahin|bina|ruka|wait/i.test(all) ? BLOCKERS.find(([pattern]) => pattern.test(all)) : undefined;
  const day = fakeDay(lines.findLast((l) => fakeDay(l) !== NO_DAY) ?? "");
  const reply: Reply = /(phone|call).*mat|number.*hata/i.test(all) || lines.some(asksToStop) ? "opt_out"
    : /nahi (ho payega|kar|le)|aur se karwa/i.test(all) ? "refused"
    : stuck ? "blocked"
    : /ho gaya|kar diya/i.test(all) ? "done"
    : day !== NO_DAY ? "firm" : "vague";
  return {
    reply, p: 0.95, stuckWith: stuck?.[1] ?? "contact", stuckP: 0.95, day, reason: null,
    blockerTitle: stuck?.[2] ?? null, blockerContact: stuck?.[3] ?? null, question: stuck?.[4] ?? null,
    nudgeOk: null, quote: lines.findLast((l) => l.split(" ").length > 2) ?? lines.at(-1) ?? "",
  };
}

export const fakeDraft = (text: string) => ({
  title: /blouse/i.test(text) ? "Blouse stitching" : /cabinet/i.test(text) ? "Kitchen cabinets" : "New work",
  contactName: /blouse|tailor/i.test(text) ? "Tailor" : /cabinet|carpenter/i.test(text) ? "Carpenter" : null,
  words: text.trim(),
  day: fakeDay(text),
});

export const FAKE_TRANSCRIPT = {
  text: "Cabinet budhvaar tak pakka",
  words: ["Cabinet", "budhvaar", "tak", "pakka"].map((text, i) => ({ text, start: i * 0.5, end: i * 0.5 + 0.4 })),
};
