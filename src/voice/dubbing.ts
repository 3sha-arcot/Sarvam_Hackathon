import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { forDocs, normalizeLocale, providerCode } from "../core/languages.ts";
import { ask, BASE, modelKey, ProviderError } from "../understand/provider.ts";
import { upload } from "../understand/upload.ts";

const JOBS = `${BASE}/dubbing/jobs`;
const at = (id: string, rest: string) => `${JOBS}/${encodeURIComponent(id)}/${rest}`;
const data = <T>(form: z.ZodType<T>) => z.object({ data: form });

/**
 * Makes a dubbing job for one language. It always uses a ready-made voice.
 * We tell Sarvam there is one speaker, because with more it copies their voices whatever we ask for.
 */
export async function createDub(from: Lang, to: Lang): Promise<{ id: string; address: string }> {
  const target = normalizeLocale(to);
  const code = target && providerCode(target, "dubbing");
  if (!code) throw new ProviderError("bad_request", "dubbing");
  const { data: job } = await ask("dubbing", JOBS, data(z.object({
    job_id: z.string().min(1), upload_url: z.string(), voice_cloning: z.boolean(),
  })), {
    headers: modelKey(), body: {
      src_lang: forDocs(from), target_langs: [code], export_options: ["video", "srt"],
      voice_cloning: false, voice_id: "ishita", num_speakers: 1, editor_flow: false, job_name: "handover",
    },
  });
  if (job.voice_cloning) throw new ProviderError("malformed", "dubbing"); // stop before the clip is sent
  return { id: job.job_id, address: job.upload_url };
}

export async function beginDub(id: string, address: string, bytes: Uint8Array<ArrayBuffer>, mime: string): Promise<void> {
  await upload("dubbing", address, bytes, mime);
  await ask("dubbing", at(id, "start"), z.unknown(), { headers: modelKey() });
}

const Live = data(z.object({ status: z.string(), current_step_label: z.string().nullish() }));
export async function dubStatus(id: string): Promise<{ state: "working" | "ready" | "failed"; step: string | null }> {
  const { data: live } = await ask("dubbing", at(id, "live-status"), Live, { method: "GET", headers: modelKey() });
  const state = live.status === "completed" || live.status === "partial_failure" ? "ready"
    : live.status === "failed" || live.status === "deleted" ? "failed" : "working";
  return { state, step: live.current_step_label ?? null };
}

const Exports = data(z.object({ exports: z.array(z.object({
  export_type: z.string(), target_language: z.string(), status: z.string(), is_stale: z.boolean().nullish(), download_url: z.string().nullish(),
})) }));
export interface Export { type: "video" | "audio" | "subtitles"; state: "working" | "ready" | "failed"; address: string | null }
const TYPE: Record<string, Export["type"]> = { video: "video", audio: "audio", srt: "subtitles" };

/** The finished files. Their addresses expire, so ask again each time and never store them. */
export async function dubFiles(id: string, to: Lang): Promise<Export[]> {
  const { data: got } = await ask("dubbing", at(id, "export-status?limit=20"), Exports, { method: "GET", headers: modelKey() });
  return got.exports.filter((e) => e.target_language === forDocs(to) && TYPE[e.export_type] && !e.is_stale).map((e) => ({
    type: TYPE[e.export_type], address: e.download_url ?? null,
    state: e.status === "completed" && e.download_url ? "ready" : e.status === "failed" ? "failed" : "working",
  }));
}

/** SRT subtitles as WebVTT, which browsers can show. Any tags are taken out. */
export const toVtt = (srt: string) => "WEBVTT\n\n" + srt.replace(/^\uFEFF/, "").replace(/\r/g, "")
  .replace(/(\d\d:\d\d:\d\d),(\d{3})/g, "$1.$2").replace(/<[^>]*>/g, "").trim() + "\n";
