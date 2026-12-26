import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { forDocs } from "../core/languages.ts";
import { ask, BASE, modelKey } from "./provider.ts";
import { upload } from "./upload.ts";

const JOBS = `${BASE}/translate/document/jobs`;
const at = (id: string, rest: string) => `${JOBS}/${encodeURIComponent(id)}/${rest}`;

/** Makes the job. Nothing has been sent yet, and nothing is charged until `begin`. One language each time. */
export const createTranslation = (name: string, from: Lang, to: Lang) =>
  ask("translate_document", JOBS, z.object({ job_id: z.string().min(1), upload_url: z.string() }), {
    headers: modelKey(), body: {
      source_language_code: forDocs(from), original_filename: name, target_language_codes: [forDocs(to)],
      use_native_numerals: false,
    },
  });

export async function beginTranslation(id: string, address: string, bytes: Uint8Array<ArrayBuffer>, mime: string) {
  await upload("translate_document", address, bytes, mime);
  await ask("translate_document", at(id, "start"), z.unknown(), { headers: modelKey() });
}

const Live = z.object({
  job_state: z.enum(["Accepted", "Running", "Completed", "PartiallyCompleted", "Failed"]),
  translations: z.array(z.object({ target_language_code: z.string(), state: z.string() })).nullish(),
});
/** Our one language counts, not the whole job: a job can be partly done and still have it. */
export async function translationStatus(id: string, to: Lang): Promise<"working" | "ready" | "failed"> {
  const live = await ask("translate_document", at(id, "live-status"), Live, { method: "GET", headers: modelKey() });
  const mine = live.translations?.find((t) => t.target_language_code === forDocs(to))?.state;
  if (mine === "Completed" || (!mine && live.job_state === "Completed")) return "ready";
  return mine === "Failed" || live.job_state === "Failed" || live.job_state === "PartiallyCompleted" ? "failed" : "working";
}

export const startExport = (id: string, to: Lang) =>
  ask("translate_document", at(id, `export?lang=${forDocs(to)}`), z.object({ export_id: z.string() }), { headers: modelKey() });

const Export = z.object({ export_state: z.enum(["Pending", "Running", "Completed", "Failed"]), download_url: z.string().nullish() });
/** The address works for about a day, so we ask for a new one each time and never store it. */
export const exportStatus = (id: string, to: Lang) =>
  ask("translate_document", at(id, `export/status?lang=${forDocs(to)}`), Export, { method: "GET", headers: modelKey() });
