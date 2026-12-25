// Who is the work really stuck with? Each situation has a known culprit.
// Run: node --conditions=react-server --env-file=.env.local evals/chains.ts [report]
// Without "report" it uses the 12 we tune on. Look at the other 20 only to report a score.
import { readFileSync } from "node:fs";
import { z } from "zod";
import { fill, GREETING, VARIABLES } from "../agent/prompt.ts";
import type { Turn } from "../src/contracts/types.ts";
import { SURE } from "../src/understand/day.ts";
import { understand } from "../src/understand/understand.ts";

process.env.SARVAM_FAKE = "0";

const Line = z.object({
  id: z.string(), set: z.enum(["tune", "report"]), task: z.string(), customer: z.string(),
  culprit: z.enum(["contact", "another_worker", "supplier", "customer"]), lines: z.array(z.string()).min(1).max(2),
  by: z.string(),
});
const set = process.argv[2] === "report" ? "report" : "tune";
const situations = readFileSync(new URL("./chains.jsonl", import.meta.url), "utf8")
  .split("\n").filter(Boolean).map((l) => Line.parse(JSON.parse(l))).filter((l) => l.set === set);

const results = await Promise.all(situations.map(async (s) => {
  const say = (who: Turn["who"], text: string): Turn => ({ who, text });
  const turns = [
    say("agent", fill(GREETING, { ...VARIABLES, customer_name: s.customer })), say("contact", "Haan boliye."),
    say("agent", `${s.task} ke baare mein poochhna tha. Kab tak ho jayega?`), say("contact", s.lines[0]),
    ...(s.lines[1] ? [say("agent", "Yeh kiske paas ruka hai?"), say("contact", s.lines[1])] : []),
    say("agent", `Samajh gayi. Main ${s.customer} ji ko bata dungi. Dhanyavaad.`),
  ];
  return { s, got: await understand({ task: s.task, lastPromise: null, turns }).catch((err: Error) => err) };
}));

const count = { "right and sure": 0, "right, low confidence": 0, "wrong, low confidence": 0, "WRONG AND SURE": 0, failed: 0 };
for (const { s, got } of results) {
  if (got instanceof Error) { count.failed++; console.log(`failed  ${s.id}: ${got.message}`); continue; }
  // In these examples the contact gives no new promise and can keep going if the delay is their own.
  const expectedReply = s.culprit === "contact" ? "vague" : "blocked";
  const right = got.reply === expectedReply && got.stuckWith === s.culprit;
  const sure = got.reply === "opt_out" || (got.p >= SURE && (got.reply !== "blocked" || got.stuckP >= SURE));
  const kind = right ? (sure ? "right and sure" : "right, low confidence") : sure ? "WRONG AND SURE" : "wrong, low confidence";
  count[kind]++;
  console.log(`${kind.padEnd(25)} ${s.id.padEnd(9)} expected ${s.culprit} (${expectedReply}), got ${got.stuckWith} ${got.stuckP.toFixed(2)} (${got.reply} ${got.p.toFixed(2)})` +
    `  ${got.blockerTitle ?? "-"} / ${got.blockerContact ?? "-"} / ${got.question ?? "-"}`);
}
console.log(`\n${set}, ${results.length} situations:`, count);
