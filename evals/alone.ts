// Do we need Prism, or would sarvam-105b do as well alone? Both read the same replies and get the same rules.
// Run: node --conditions=react-server --env-file=.env.local evals/alone.ts       real credits, two requests a reply
// The number that matters most is vague replies saved as promises.
import { z } from "zod";

import { askPrism, REPLIES } from "../src/understand/prism.ts";
import { askJson } from "../src/understand/sarvam.ts";
import { replies } from "./data.ts";

process.env.SARVAM_FAKE = "0";
const KINDS = Object.keys(REPLIES) as [string, ...string[]];
const RULES = `A worker answers a customer's question about when their work will be ready. Pick the one that fits the answer.\n${
  Object.entries(REPLIES).map(([kind, means]) => `${kind}: ${means}`).join("\n")}\n\nreply: the one that fits.`;
const Alone = z.object({ reply: z.enum(KINDS) });

const talk = (task: string, words: string) => `Agent: ${task} kab tak ho jayega?\nContact: ${words}`;
const timed = async (run: () => Promise<string>) => {
  const started = Date.now();
  const got = await run().catch(() => "failed");
  return { got, ms: Date.now() - started };
};
const rows: { want: string; words: string; prism: { got: string; ms: number }; alone: { got: string; ms: number } }[] = [];
for (let i = 0; i < replies.length; i += 10) { // ten at a time, to stay under the limit
  rows.push(...await Promise.all(replies.slice(i, i + 10).map(async ({ task, words, reply }) => {
    const conversation = talk(task, words);
    const [prism, alone] = await Promise.all([
      timed(async () => (await askPrism({ task, lastPromise: null, conversation, lines: [words] })).reply),
      timed(async () => (await askJson(Alone, RULES, `The work: ${task}\n\n${conversation}`)).reply),
    ]);
    return { want: reply, words, prism, alone };
  })));
}
console.log(`| ${rows.length} replies | Right | Vague saved as firm | Missed "stop calling" | Failed | Middle time |\n|---|---|---|---|---|---|`);
for (const [name, who] of [["Prism", "prism"], ["sarvam-105b alone", "alone"]] as const) {
  const of = (want: string) => rows.filter((r) => r.want === want);
  const ms = rows.map((r) => r[who].ms).toSorted((a, b) => a - b)[Math.floor(rows.length / 2)];
  console.log(`| ${name} | ${rows.filter((r) => r[who].got === r.want).length} of ${rows.length} | ${of("vague").filter((r) => r[who].got === "firm").length} of ${of("vague").length
  } | ${of("opt_out").filter((r) => r[who].got !== "opt_out").length} of ${of("opt_out").length} | ${rows.filter((r) => r[who].got === "failed").length} | ${ms} ms |`);
}
for (const r of rows) if (r.prism.got !== r.want || r.alone.got !== r.want) console.log(`"${r.words}" is ${r.want}. Prism: ${r.prism.got}. Alone: ${r.alone.got}.`);
