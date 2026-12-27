// A long question can be three small ones. Every part must be the asker's own words, in order.
const JOIN = /[,;?।]+|\s(?:aur|and|और|tatha|plus)\s/iu;

/** Worth splitting: it has more than one piece that says something. */
export const looksMany = (question: string) => pieces(question).length > 1;
const pieces = (question: string) => question.split(JOIN).map((p) => p.trim()).filter((p) => /\p{L}/u.test(p));

/** Splits at commas, question marks and "aur". Used in sample mode, where no model runs. */
export const splitPlainly = (question: string) => ownWords(question, pieces(question).slice(0, 3));

/** Two or three parts, each word for word from the question and none overlapping. Otherwise nothing. */
export function ownWords(question: string, parts: string[]): string[] {
  const clean = parts.map((p) => p.trim().replace(/[\s,;?।]+$/u, "").replace(/^[\s,;]+/u, ""));
  if (clean.length < 2 || clean.length > 3) return [];
  if (!/\s/.test(clean[0])) return []; // "Laal" from "Laal aur safed mein se kaunsa?" isn't a question
  const text = question.toLowerCase();
  let from = 0;
  for (const part of clean) {
    const at = /\p{L}/u.test(part) ? text.indexOf(part.toLowerCase(), from) : -1;
    if (at < 0) return [];
    from = at + part.length;
  }
  return clean;
}

/** Letters for each answer, so that all of it fits in the 300 an answer can have. 0 means it can't be split. */
export function roomFor(parts: string[]): number {
  const room = Math.floor((300 - parts.reduce((n, p) => n + p.length + 4, 0)) / parts.length);
  return room < 30 ? 0 : room;
}

/** One answer from the small ones. A part you skipped is left out. */
export const joinAnswers = (parts: string[], answers: string[]) =>
  parts.flatMap((p, i) => (answers[i]?.trim() ? [`${p}: ${answers[i].trim().replace(/[.\s]+$/, "")}.`] : [])).join(" ");
