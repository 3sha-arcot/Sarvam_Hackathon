import "server-only";
import { z } from "zod";
import type { Line } from "./document.ts";
import { ask, BASE, modelKey, ProviderError, safeUrl } from "./provider.ts";
import { upload } from "./upload.ts";

const JOB = `${BASE}/speech-to-text/job/v1`;
const FILE = "meeting.wav";
const Links = (field: "upload_urls" | "download_urls") =>
  z.object({ [field]: z.record(z.string(), z.object({ file_url: z.string() })) });

/** Saaras reads a longer recording in the background, and says when a different person starts talking. */
export async function createMeeting(): Promise<string> {
  const { job_id } = await ask("meeting", JOB, z.object({ job_id: z.string().min(1) }), {
    headers: modelKey(), body: {
      job_parameters: { model: "saaras:v4", mode: "transcribe", language_code: "unknown", with_diarization: true },
    },
  });
  return job_id;
}

export async function beginMeeting(id: string, bytes: Uint8Array<ArrayBuffer>, mime: string): Promise<void> {
  const links = await ask("meeting", `${JOB}/upload-files`, Links("upload_urls"), {
    headers: modelKey(), body: { job_id: id, files: [FILE] }, repeatable: true,
  });
  const link = links.upload_urls[FILE]?.file_url;
  if (!link) throw new ProviderError("malformed", "meeting");
  await upload("meeting", link, bytes, mime);
  await ask("meeting", `${JOB}/${encodeURIComponent(id)}/start`, z.unknown(), { headers: modelKey() });
}

const Status = z.object({
  job_state: z.string(),
  job_details: z.array(z.object({ outputs: z.array(z.object({ file_name: z.string() })).nullish(), state: z.string().nullish() })).nullish(),
});
export async function meetingStatus(id: string): Promise<{ state: "working" | "ready" | "failed"; file: string | null }> {
  const s = await ask("meeting", `${JOB}/${encodeURIComponent(id)}/status`, Status, { method: "GET", headers: modelKey() });
  const file = s.job_details?.[0]?.outputs?.[0]?.file_name ?? null;
  if (s.job_state === "Failed" || (s.job_state === "Completed" && !file)) return { state: "failed", file: null };
  return { state: file && /Completed/.test(s.job_state) ? "ready" : "working", file };
}

const Heard = z.object({
  transcript: z.string(),
  diarized_transcript: z.object({ entries: z.array(z.object({
    transcript: z.string(), start_time_seconds: z.number().nullish(), end_time_seconds: z.number().nullish(), speaker_id: z.string(),
  })) }).nullish(),
});
const ms = (s: number | null | undefined) => (typeof s === "number" ? Math.round(s * 1000) : undefined);

/** Speakers are "Speaker 1", "Speaker 2". A label is not a name, so we never say who it was. */
export async function readMeeting(id: string, file: string): Promise<Line[]> {
  const links = await ask("meeting", `${JOB}/download-files`, Links("download_urls"), {
    headers: modelKey(), body: { job_id: id, files: [file] }, repeatable: true,
  });
  const link = links.download_urls[file]?.file_url;
  if (!link) throw new ProviderError("malformed", "meeting");
  const heard = await ask("meeting", safeUrl(link, "meeting"), Heard, { method: "GET" });
  const labels = new Map<string, string>();
  const entries = heard.diarized_transcript?.entries ?? [];
  if (entries.length === 0) {
    return heard.transcript.split(/(?<=[.?!।])\s+/).filter(Boolean).map((text) => ({ text, page: null, box: null }));
  }
  return entries.filter((e) => e.transcript.trim()).map((e) => {
    if (!labels.has(e.speaker_id)) labels.set(e.speaker_id, `Speaker ${labels.size + 1}`);
    return {
      text: e.transcript.trim(), page: null, box: null, speaker: labels.get(e.speaker_id),
      startMs: ms(e.start_time_seconds), endMs: ms(e.end_time_seconds),
    };
  });
}
