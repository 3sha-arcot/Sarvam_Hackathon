import type { Turn } from "../contracts/types.ts";

const plain = (s: string) => s.toLowerCase().replace(/[\p{P}\s]+/gu, " ").trim();

/**
 * Makes sure a quote is something they really said. If the model changed a word,
 * its version is dropped and we show one of their own lines instead.
 */
export function exactQuote(quote: string, lines: string[]): string {
  const wanted = quote.trim();
  if (wanted && lines.some((l) => l.includes(wanted))) return wanted;
  const close = plain(wanted) && lines.find((l) => plain(l).includes(plain(wanted)));
  if (close) return close; // only the capitals or commas differed, so use their line as it was
  return lines.findLast((l) => plain(l).split(" ").length > 2) ?? lines.at(-1) ?? "";
}

export const contactLines = (turns: Turn[]) =>
  turns.filter((t) => t.who === "contact").map((t) => t.text.trim()).filter(Boolean);
