/** Trades people name on these calls, and the plain name for their work. Roman or Devanagari, as the transcript writes them. */
const TRADES: [worker: string, work: string, said: RegExp][] = [
  ["Electrician", "Wiring", /\b(electrician|bijli ?wal[aie]|bijlee ?wal[aie])\b|इलेक्ट्र[ीि]?[शस]ि?यन|बिजली ?वाल/iu],
  ["Plumber", "Plumbing", /\b(plumber|nal ?wal[aie])\b|प्लंबर|प्लम्बर|नल ?वाल/iu],
  ["Carpenter", "Carpentry", /\b(carpenter|badhai|barhai)\b|कारपेंटर|बढ़ई/iu],
  ["Painter", "Painting", /\bpainter\b|पेंटर/iu],
  ["Tailor", "Stitching", /\b(tailor|darzi|darji)\b|टेलर|दर्जी|दर्ज़ी/iu],
  ["AC mechanic", "AC work", /\bac (mechanic|wal[aie]|waal[aie])\b|एसी ?(मैकेनिक|वाल)/iu],
];
/** They're talking about themselves, or about someone who has already finished. */
const NOT_WAITING = /\b(hoon|hun|i am|i'm|aa ?gay[ae]|ho ?gay[ae]|kar ?diya|kar ?chuk[ae]|done|finished)\b|हूँ|हूं|गया|गये|दिया|चुका/iu;

/**
 * The one trade the contact names, for when sarvam-105b can't tell us who they're waiting for.
 * Two trades, or none, is a question for the user, so it returns null instead of choosing.
 */
export function workerNamed(lines: string[]): { title: string; worker: string } | null {
  const waiting = lines.flatMap((l) => l.split(/[.!?।,;]+/)).filter((part) => !NOT_WAITING.test(part)).join(". ");
  const named = TRADES.filter(([, , said]) => said.test(waiting));
  return named.length === 1 ? { worker: named[0][0], title: named[0][1] } : null;
}
