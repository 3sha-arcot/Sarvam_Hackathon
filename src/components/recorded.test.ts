import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { RECORDED } from "./recorded";

test("the home page shows the translations Sarvam really gave, unchanged", () => {
  const run = JSON.parse(readFileSync("evals/results/languages.json", "utf8")) as { live: boolean; at: string; results: { lang: string; show: string[] }[] };
  expect(run.live).toBe(true);
  expect(run.at).toMatch(/^2026-12-26/);
  const real = Object.fromEntries(run.results.map((r) => [r.lang, r.show.find((s) => s.startsWith("translated: "))?.slice(12)]));
  for (const [lang, line] of Object.entries(RECORDED)) expect(line, lang).toBe(real[lang]);
});
