// Saves what a live run found, so a number in the docs can be traced to the code that made it.
// Everything in here is made up by us, so it's safe in a public repo. Never record a real person's words.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();

/** Writes evals/results/{name}.json. `changed` is true when the code had edits that weren't committed yet. */
export function record(name: string, models: string[], result: object): void {
  const about = {
    name, at: new Date().toISOString(), commit: git("rev-parse", "HEAD"), changed: git("status", "--porcelain", "--", "src", "evals/*.ts", "evals/*.jsonl") !== "",
    live: process.env.SARVAM_FAKE === "0", node: process.version, models, by: "Every example was written by Claude",
  };
  const dir = new URL("./results/", import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(`${name}.json`, dir), JSON.stringify({ ...about, ...result }, null, 1) + "\n");
}

/** How far the stated chances were from what happened: 0 is perfect, 0.25 is a coin toss. */
export const brier = (rows: { p: number; right: boolean }[]) => rows.reduce((sum, r) => sum + (r.p - Number(r.right)) ** 2, 0) / rows.length;

/** When it says 90%, is it right 90% of the time? */
export function reliability(rows: { p: number; right: boolean }[]) {
  return [[0, 0.5], [0.5, 0.7], [0.7, 0.9], [0.9, 1.01]].map(([from, to]) => {
    const here = rows.filter((r) => r.p >= from && r.p < to);
    return { from, to: Math.min(1, to), count: here.length, said: mean(here.map((r) => r.p)), right: mean(here.map((r) => Number(r.right))) };
  });
}
const mean = (n: number[]) => (n.length ? Number((n.reduce((a, b) => a + b, 0) / n.length).toFixed(3)) : null);
