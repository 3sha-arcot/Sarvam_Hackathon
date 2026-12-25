import type { Turn } from "@/contracts/types";

const words = (s: string) => s.toLowerCase().replace(/[\p{P}\s]+/gu, " ").trim();

/**
 * Adds a live line. When someone pauses mid-sentence, Sarvam sends the start of it,
 * then an answer the contact talked over, then the full sentence. Keep only the full one.
 */
export function addTurn(turns: Turn[], next: Turn): Turn[] {
  if (next.who === "contact") {
    const i = turns.findLastIndex((t) => t.who === "contact");
    const before = i >= 0 ? words(turns[i].text) : "";
    const now = words(next.text);
    const grew = i >= turns.length - 2 && now.startsWith(before);
    // Heard again, slightly differently: "parso to pakka", then "parso to pak pakka ho jayega".
    const opening = before.split(" ").slice(0, 2).join(" ") + " ";
    const heardAgain = i === turns.length - 1 && now.length > before.length && now.startsWith(opening);
    if (before && (grew || heardAgain)) return [...turns.slice(0, i), next];
  }
  return [...turns, next];
}
