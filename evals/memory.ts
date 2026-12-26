// Can we find what someone said? It compares matching words with matching meaning, on the same questions.
// Run: node --conditions=react-server evals/memory.ts [report]                              words only, costs nothing
//      node --conditions=react-server --env-file=.env.local evals/memory.ts [report] live   adds EmbeddingGemma, real credits
import { alikeNames, rank, type Entry } from "../src/core/search.ts";
import { alike, embed } from "../src/understand/embed.ts";
import { askPrismSame } from "../src/understand/prism.ts";
import { record } from "./record.ts";
import { DIFFERENT, NOTHING, REPORT, SAID, SAME, TUNE } from "./memory-data.ts";

const live = process.argv.includes("live");
const set = process.argv.includes("report") ? "report" : "tune";
if (live) process.env.SARVAM_FAKE = "0";

const entries = SAID.map(([contactName, title, quote], i): Entry => ({
  id: String(i), taskId: title, title, contactName, quote, saidOn: null, text: `${contactName}. ${title}. ${quote}`,
}));
const results: object[] = [];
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
  results.push({ name, at1, at3, of: asks.length, mrr: mrr / asks.length, missed: set === "tune" ? missed : missed.length });
  console.log(`| ${name} | ${at1} of ${asks.length} | ${at3} of ${asks.length} | ${(mrr / asks.length).toFixed(2)} |`);
  return missed;
}
/** `is` says whether two names are the same work. */
async function pairs(name: string, is: (a: string, b: string) => boolean | Promise<boolean>) {
  const joined = async (list: [string, string][]) => {
    const got = await Promise.all(list.map(([a, b]) => is(a, b)));
    return { yes: list.filter((_, i) => got[i]), no: list.filter((_, i) => !got[i]) };
  };
  const [right, wrong] = await Promise.all([joined(same), joined(different)]);
  results.push({ name, samePairs: same.length, found: right.yes.length, differentPairs: different.length, joined: wrong.yes.length });
  console.log(`| ${name} | ${right.yes.length} of ${same.length} | ${wrong.yes.length} of ${different.length} |`);
  if (set === "tune" && name.includes("Prism")) console.log("\nPrism missed:", right.no, "and wrongly joined:", wrong.yes);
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
  const odd = await embed(NOTHING[set], "find");
  const empty = NOTHING[set].filter((q, n) => rank(entries, q, (e) => alike(odd[n], stored[Number(e.id)])).length === 0);
  results.push({ name: "Finds nothing when nothing fits", right: empty.length, of: odd.length });
  console.log(`\nFinds nothing for a question about nothing: ${empty.length} of ${odd.length}`);
  const at = new Map([...SAME, ...DIFFERENT].flat().map((name, i) => [name, names[i]]));
  close = (a, b) => alike(at.get(a)!, at.get(b)!);
  console.log(`\n${Date.now() - started} ms for all of it`);
}
// Half the pairs to tune on, half to report.
const half = <T>(list: T[]) => list.filter((_, i) => i % 2 === (set === "tune" ? 0 : 1));
const [same, different] = [half(SAME), half(DIFFERENT)];
console.log(`\n| Same work? ${same.length} that are, ${different.length} that aren't | Found | Wrongly joined |\n|---|---|---|`);
await pairs("Matching words", alikeNames);
if (close) {
  for (const limit of [0.8, 0.9, 0.95]) await pairs(`Words, or meaning over ${limit}`, (a, b) => alikeNames(a, b) || close(a, b) >= limit);
  await pairs("Words, or Prism", async (a, b) => alikeNames(a, b) || (await askPrismSame(b, [a])) === 0);
}
if (set === "tune") console.log("\nMissed:", missed);
if (live) record(`memory-${set}`, ["google/embeddinggemma", "sarvam-prism"], { results });
