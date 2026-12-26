// Can we find what someone said? It compares matching words with matching meaning, on the same questions.
// Run: node --conditions=react-server evals/memory.ts [report]                              words only, costs nothing
//      node --conditions=react-server --env-file=.env.local evals/memory.ts [report] live   adds EmbeddingGemma, real credits
import { alikeNames, rank, type Entry } from "../src/core/search.ts";
import { alike, embed } from "../src/understand/embed.ts";
import { DIFFERENT, REPORT, SAID, SAME, TUNE } from "./memory-data.ts";

const live = process.argv.includes("live");
const set = process.argv.includes("report") ? "report" : "tune";
if (live) process.env.SARVAM_FAKE = "0";

const entries = SAID.map(([contactName, title, quote], i): Entry => ({
  id: String(i), taskId: title, title, contactName, quote, saidOn: null, text: `${contactName}. ${title}. ${quote}`,
}));
const asks = set === "report" ? REPORT : TUNE;

function score(name: string, find: (question: string, n: number) => string[]) {
  let at1 = 0, at3 = 0, mrr = 0;
  const missed: string[] = [];
  asks.forEach(([question, want], n) => {
    const place = find(question, n).findIndex((id) => want.includes(Number(id)));
    if (place === 0) at1++;
    if (place >= 0 && place < 3) at3++; else missed.push(question);
    if (place >= 0) mrr += 1 / (place + 1);
  });
  console.log(`| ${name} | ${at1} of ${asks.length} | ${at3} of ${asks.length} | ${(mrr / asks.length).toFixed(2)} |`);
  return missed;
}
/** `is` says whether two names are the same work. */
function pairs(name: string, is: (a: string, b: string) => boolean) {
  const right = SAME.filter(([a, b]) => is(a, b)).length, wrong = DIFFERENT.filter(([a, b]) => is(a, b)).length;
  console.log(`| ${name} | ${right} of ${SAME.length} | ${wrong} of ${DIFFERENT.length} |`);
}

console.log(`| ${set}, ${SAID.length} statements | Right one first | In the first 3 | MRR |\n|---|---|---|---|`);
const missed = { words: score("Matching words", (q) => rank(entries, q, null).map((h) => h.id)), meaning: [] as string[] };
let close: ((a: string, b: string) => number) | null = null;
if (live) {
  const started = Date.now();
  const [stored, asked, names] = await Promise.all([
    embed(entries.map((e) => e.text), "store"), embed(asks.map(([q]) => q), "find"), embed([...SAME, ...DIFFERENT].flat(), "compare"),
  ]);
  missed.meaning = score("Meaning and words", (q, n) => rank(entries, q, (e) => alike(asked[n], stored[Number(e.id)])).map((h) => h.id));
  const at = new Map([...SAME, ...DIFFERENT].flat().map((name, i) => [name, names[i]]));
  close = (a, b) => alike(at.get(a)!, at.get(b)!);
  console.log(`\n${Date.now() - started} ms for all of it`);
}
console.log("\n| Same work? 25 that are, 25 that aren't | Found | Wrongly joined |\n|---|---|---|");
pairs("Matching words", alikeNames);
if (close) for (const limit of [0.7, 0.75, 0.8, 0.85, 0.9]) pairs(`Words, or meaning over ${limit}`, (a, b) => alikeNames(a, b) || close(a, b) >= limit);
if (set === "tune") console.log("\nMissed:", missed);
