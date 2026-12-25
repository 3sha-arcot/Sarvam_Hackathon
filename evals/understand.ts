// Card C1. Runs eight typed conversations through the real `understand`: at least one
// for each kind of reply. Uses real credits, a very small amount.
// Run: node --conditions=react-server --env-file=.env.local evals/understand.ts
import type { Understanding } from "../src/contracts/types.ts";
import { understand } from "../src/understand/understand.ts";
import { conversations } from "./conversations.ts";

process.env.SARVAM_FAKE = "0"; // a score from the stand-ins would mean nothing

const results = await Promise.all(conversations.map(async ({ name, expected, ...call }) => {
  const got: Understanding | Error = await understand(call).catch((err: Error) => err);
  return { name, expected, got };
}));

let right = 0;
for (const { name, expected, got } of results) {
  if (got instanceof Error) { console.log(`FAILED  ${name}: ${got.message}`); continue; }
  const wrong = Object.entries(expected).filter(([k, v]) =>
    JSON.stringify(got[k as keyof Understanding]) !== JSON.stringify(v));
  if (wrong.length === 0) right++;
  console.log(`${wrong.length ? "WRONG" : "right"}  ${name}  (${got.reply} ${got.p.toFixed(2)}, stuck with ${got.stuckWith} ${got.stuckP.toFixed(2)})`);
  for (const [k, v] of wrong) console.log(`       ${k}: got ${JSON.stringify(got[k as keyof Understanding])}, expected ${JSON.stringify(v)}`);
  console.log(`       "${got.quote}"${got.blockerTitle ? `  waiting for: ${got.blockerTitle}` : ""}${got.question ? `  ask: ${got.question}` : ""}`);
}
console.log(`\n${right} of ${conversations.length} fully right`);
