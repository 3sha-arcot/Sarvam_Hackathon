// Do we end up with the right date? A wrong date is much worse than no date, because then we just ask.
// Run: node --conditions=react-server --env-file=.env.local evals/days.ts [report]
// Without "report" it uses the 12 we tune on. Look at the other 20 only to report a score.
import { readFileSync } from "node:fs";
import { z } from "zod";
import { resolveDate } from "../src/core/dates.ts";
import { readDay } from "../src/understand/day.ts";
import { askPrism } from "../src/understand/prism.ts";

const TODAY = "2026-12-28"; // a Monday
const Line = z.object({
  id: z.string(), set: z.enum(["tune", "report"]), words: z.string(), due: z.iso.date().nullable(), by: z.string(),
});
const set = process.argv[2] === "report" ? "report" : "tune";
const lines = readFileSync(new URL("./days.jsonl", import.meta.url), "utf8")
  .split("\n").filter(Boolean).map((l) => Line.parse(JSON.parse(l))).filter((l) => l.set === set);

const results = await Promise.all(lines.map(async (l) => ({
  l, got: await askPrism({ task: "Curtains", lastPromise: "Ravivaar ko de dunga", conversation: [
    "Agent: Curtains ke liye aapne kaha tha: \"Ravivaar ko de dunga\". Ab kab tak ho jayega?",
    `Contact: ${l.words}`, "Agent: Theek hai. Dhanyavaad.",
  ].join("\n"), lines: [l.words] }).catch((err: Error) => err),
})));

const count = { right: 0, "no date, so we ask": 0, "WRONG DATE": 0, failed: 0 };
for (const { l, got } of results) {
  if (got instanceof Error) { count.failed++; console.log(`failed  ${l.id}: ${got.message}`); continue; }
  const due = resolveDate(readDay(got.day, l.words, TODAY).day, TODAY);
  const date = due !== null && due >= TODAY ? due : null; // as in src/core/changes.ts
  const kind = date === l.due ? "right" : date === null ? "no date, so we ask" : "WRONG DATE";
  count[kind]++;
  if (kind !== "right") console.log(`${kind}  ${l.id} "${l.words}" we said ${l.due}, got ${date}  (${got.day.day} ${got.day.p.toFixed(2)}, ${got.day.number} ${got.day.numberP.toFixed(2)})`);
}
console.log(`\n${set}, ${lines.length} replies:`, count);
