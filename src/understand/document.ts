import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { forDocs } from "../core/languages.ts";
import { ask, BASE, modelKey, ProviderError } from "./provider.ts";

export const MAX_PAGES = 10;
const DOC_AI = `${BASE}/doc-ai/v1/job`;

/** One piece of text and where it was. For sound there is a time instead of a page. */
export interface Line {
  text: string;
  page: number | null;
  box: [number, number, number, number] | null;
  startMs?: number;
  endMs?: number;
  speaker?: string;
}
export type Writing = "printed" | "handwritten" | "mixed";

const Started = z.object({ job_id: z.string().min(1) });
/** `key` is our own job ID. Sending it twice never makes Sarvam do the work, or charge for it, twice. */
const start = (path: string, file: File, key: string, fields: Record<string, string>) => {
  const form = new FormData();
  form.set("file", file);
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return ask("document", `${DOC_AI}/${path}`, Started, {
    headers: { ...modelKey(), "Idempotency-Key": key }, body: form, timeoutMs: 45_000, repeatable: true,
  });
};
const language = (lang: Lang | null) => (lang ? forDocs(lang) : "indic");

export const startParse = async (file: File, key: string, lang: Lang | null, writing: Writing) =>
  (await start("parse", file, key, { language: language(lang), content_type: writing, output_format: "json" })).job_id;

const text = (description: string) => ({ type: "string", description });
/** What we ask for from a quotation or a receipt. */
const QUOTATION = {
  type: "object",
  properties: {
    seller: text("The business or person who wrote this document"),
    issued_on: text("The date printed on the document, exactly as printed"),
    items: {
      type: "array", description: "Each separate piece of work or thing to be delivered",
      items: {
        type: "object",
        properties: {
          work: text("A short name for the work or the thing, such as Kitchen cabinets"),
          when: text("The words about when it will be ready, exactly as printed. Empty if there are none"),
          condition: text("Any condition for that day, exactly as printed, such as: after wiring. Empty if there is none"),
        },
      },
    },
  },
};
export const startExtract = async (file: File, key: string, lang: Lang | null) =>
  (await start("extract", file, key, {
    language: language(lang), schema: JSON.stringify(QUOTATION), mode: "basic",
    instructions: "Copy words exactly as printed. Leave a field empty when the document doesn't say it. Never work out a date.",
  })).job_id;

const Status = z.object({
  status: z.string(), usage: z.object({ pages_total: z.number().nullish() }).nullish(),
  error: z.object({ code: z.string() }).nullish(),
});
export interface Progress { over: boolean; failed: boolean; partial: boolean; pages: number | null; code: string | null }

export async function documentStatus(id: string): Promise<Progress> {
  const s = await ask("document", `${DOC_AI}/${encodeURIComponent(id)}/status`, Status, { method: "GET", headers: modelKey() });
  const failed = s.status === "failed" || s.status === "rejected";
  return {
    failed, partial: s.status === "partially_completed", pages: s.usage?.pages_total ?? null, code: s.error?.code ?? null,
    over: failed || s.status === "completed" || s.status === "partially_completed",
  };
}

const results = <T>(id: string, form: z.ZodType<T>) =>
  ask("document", `${DOC_AI}/${encodeURIComponent(id)}/results`, form, { method: "GET", headers: modelKey(), timeoutMs: 30_000 });

const Box = z.tuple([z.number(), z.number(), z.number(), z.number()]);
/** A box we can't trust is left out, and then the screen shows only the page number. */
const box = (b: unknown): Line["box"] => {
  const found = Box.safeParse(b);
  return found.success && found.data.every((n) => n >= 0 && n <= 1) && found.data[0] < found.data[2] && found.data[1] < found.data[3]
    ? found.data : null;
};

const Parsed = z.object({
  type: z.literal("digitise"),
  documents: z.array(z.object({
    pages: z.array(z.object({
      page_num: z.int(),
      blocks: z.array(z.object({ text: z.string().nullish(), reading_order: z.number().nullish(), bbox_norm: z.unknown() })).nullish(),
    })).nullish(),
  })),
});

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };
/** Tables come back as HTML. We keep one line per row, and no tags. */
export const plainText = (html: string) => html
  .replace(/<\/(tr|p|li|h\d)>|<br\s*\/?>/gi, "\n").replace(/<\/t[dh]>\s*(?=<t)/gi, " | ").replace(/<[a-z/!][^>]*>/gi, "")
  .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ENTITIES[name])
  .split("\n").map((l) => l.replace(/[ \t]+/g, " ").replace(/^[ |]+|[ |]+$/g, "")).filter(Boolean);

export async function readParse(id: string): Promise<Line[]> {
  const { documents } = await results(id, Parsed);
  return documents.flatMap((d) => d.pages ?? []).slice(0, MAX_PAGES).flatMap((page) =>
    (page.blocks ?? []).toSorted((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)).flatMap((b) =>
      plainText(b.text ?? "").map((line): Line => ({ text: line, page: page.page_num, box: box(b.bbox_norm) }))));
}

export interface QuotedItem { work: string; when: string; condition: string; page: number | null; box: Line["box"]; sure: number }
export interface Quotation { seller: string | null; issuedOn: string | null; items: QuotedItem[] }

const words = z.string().nullish().transform((s) => s?.trim() ?? "");
const Extracted = z.object({
  type: z.literal("extract"),
  result: z.object({
    seller: words, issued_on: words,
    items: z.array(z.object({ work: words, when: words, condition: words })).nullish(),
  }),
  annotations: z.unknown(),
});
const Leaf = z.object({
  confidence: z.number().nullish(),
  sources: z.array(z.object({ page_num: z.int().nullish(), bbox_norm: z.unknown() })).nullish(),
});

export async function readExtract(id: string): Promise<Quotation> {
  const { result, annotations } = await results(id, Extracted);
  const notes = (annotations as { items?: Record<string, unknown>[] } | null)?.items;
  return {
    seller: result.seller || null, issuedOn: result.issued_on || null,
    items: (result.items ?? []).filter((i) => i.work).map((item, i) => {
      const about = Leaf.safeParse(notes?.[i]?.[item.when ? "when" : "work"]).data;
      const source = about?.sources?.[0];
      return { ...item, page: source?.page_num ?? null, box: box(source?.bbox_norm), sure: about?.confidence ?? 0 };
    }),
  };
}

const PROBLEMS: Record<string, string> = {
  DOCUMENT_UNREADABLE: "Sarvam couldn't read that file. Try a sharper photo, or type the promise.",
  DOCUMENT_TOO_LARGE: "That file is too big. Try only the page with the promise.",
};
export const documentProblem = (code: string | null) =>
  PROBLEMS[code ?? ""] ?? "Sarvam couldn't read that one. Try again, or type the promise.";
export const isGone = (err: unknown) => err instanceof ProviderError && err.code === "not_found";
