import "server-only";
import { z } from "zod";
import { isLive } from "../voice/sarvam.ts";
import { ask, BASE, modelKey, ProviderError } from "./provider.ts";

/** Changes when the model or the words around the text change, so old vectors are never compared with new ones. */
export const VECTORS = "embeddinggemma-2/p1";
const SIZE = 768;
const MAX_LETTERS = 2000;
const BATCH = 64;

const PREFIX = { store: "title: none | text: ", find: "task: search result | query: ", compare: "task: sentence similarity | query: " };

const Answer = z.object({ data: z.array(z.object({ index: z.int().min(0), embedding: z.array(z.number()).length(SIZE) })) });

/** One vector for each text, in the same order. Throws when embeddings are off: we never make vectors up. */
export async function embed(texts: string[], use: keyof typeof PREFIX): Promise<number[][]> {
  if (!isLive()) throw new ProviderError("off", "embeddings");
  const all: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const input = texts.slice(i, i + BATCH).map((t) => PREFIX[use] + t.slice(0, MAX_LETTERS));
    const { data } = await ask("embeddings", `${BASE}/v2/embeddings`, Answer, {
      headers: modelKey(), body: { model: "embeddinggemma-2", input }, repeatable: true,
    });
    const byIndex = new Map(data.map((d) => [d.index, d.embedding]));
    for (let n = 0; n < input.length; n++) {
      const v = byIndex.get(n);
      const length = v ? Math.hypot(...v) : 0;
      if (!v || !Number.isFinite(length) || Math.abs(length - 1) > 0.02) throw new ProviderError("malformed", "embeddings");
      all.push(v);
    }
  }
  return all;
}

/** How alike two texts are, from -1 to 1. Both vectors have length 1, so this is the cosine. */
export const alike = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);
