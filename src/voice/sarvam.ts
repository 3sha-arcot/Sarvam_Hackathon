import "server-only";
import { capability, normalizeLocale } from "../core/languages.ts";
import type { Turn } from "@/contracts/types";

const BASE = "https://apps.sarvam.ai/api";

/** Real calls cost credits, so they stay off unless SARVAM_FAKE is exactly "0". */
export const isLive = () => process.env.SARVAM_FAKE === "0";

/**
 * An agent for each other language, as "kn-IN=app-id@3,ta-IN=app-id@1" in SARVAM_AGENT_LOCALES.
 * A language that isn't there gets a typed call. The browser can't choose an agent.
 */
function agentFor(lang: string | undefined): { app: string; version: string } | null {
  const id = normalizeLocale(lang);
  if (!id || !capability(id, "voiceAgent").documented) return null;
  const entry = (process.env.SARVAM_AGENT_LOCALES ?? "").split(",").map((s) => s.trim()).find((s) => lang && s.startsWith(`${lang}=`));
  const parts = entry?.slice(entry.indexOf("=") + 1).match(/^([A-Za-z0-9_-]+)@([1-9][0-9]*)$/);
  return parts ? { app: parts[1], version: parts[2] } : null;
}
export const canSpeak = (lang: string | undefined) => !lang || lang === "hi-IN" || agentFor(lang) !== null;

function settings(lang?: string) {
  const { SARVAM_VOICE_KEY: key, SARVAM_ORG_ID: org, SARVAM_WORKSPACE_ID: workspace,
    SARVAM_APP_ID: app, SARVAM_APP_VERSION: version } = process.env;
  if (!key || !org || !workspace || !app || !version) {
    throw new Error("Voice settings are missing. See .env.example.");
  }
  const other = lang && lang !== "hi-IN" ? agentFor(lang) : null;
  if (lang && lang !== "hi-IN" && !other) throw new Error(`No voice agent is set up for ${lang}.`);
  return { key, org, workspace, app, version, ...other };
}

const get = (url: string, key: string) =>
  fetch(url, { headers: { "X-API-Key": key }, cache: "no-store", signal: AbortSignal.timeout(15_000) });

/** Asks Sarvam for the one-time address of a new call. Nothing from the browser is sent on. */
export function requestSignedUrl(lang?: string): Promise<Response> {
  const s = settings(lang);
  return get(`${BASE}/app-runtime/orgs/${s.org}/workspaces/${s.workspace}/apps/${s.app}/url` +
    `?interaction_type=call&version=${encodeURIComponent(s.version)}`, s.key);
}

/** Interaction IDs look like 20261225/40307270-03:05:29-aw17d050. */
export const isInteractionId = (id: string) => /^\d{8}\/[\w:-]{1,80}$/.test(id);

function analytics(kind: "transcripts" | "recordings", interactionId: string, lang?: string): Promise<Response> {
  if (!isInteractionId(interactionId)) throw new Error("That call ID doesn't look right.");
  const s = settings(lang);
  return get(`${BASE}/analytics/v1/${s.org}/${s.workspace}/${s.app}/${kind}/${interactionId}`, s.key);
}

/** Sarvam's own transcript of a finished call. Null if it isn't there. */
export async function getTranscript(interactionId: string, lang?: string): Promise<Turn[] | null> {
  const res = await analytics("transcripts", interactionId, lang);
  if (!res.ok) return null;
  const body = (await res.json()) as { messages?: { role: string; content: string }[] };
  const turns = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content?.trim())
    .map((m): Turn => ({ who: m.role === "user" ? "contact" : "agent", text: m.content.trim() }));
  return turns.length ? turns : null;
}

/** WAV with the contact on the left and the agent on the right. Null until it's ready. */
export async function getRecording(interactionId: string, lang?: string): Promise<ArrayBuffer | null> {
  const res = await analytics("recordings", interactionId, lang);
  return res.ok ? res.arrayBuffer() : null;
}
