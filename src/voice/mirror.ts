// Khud Ko Call: your own voice reading a line code chose. The voice is never saved: Sarvam's /voices/create
// is not used. The short clip stays in your open tab and is sent along with each line.
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { secretFor } from "@/db/accounts";
import { ask, BASE, modelKey } from "../understand/provider.ts";
import { isLive } from "./sarvam.ts";
import { encode } from "./tone.ts";
import { speak } from "./tts.ts";

const GOOD_FOR = 30 * 60_000;

const signature = async (sessionId: string, expires: number, clip: Blob) => createHmac("sha256", secretFor("voice-consent"))
  .update(`${sessionId}.${expires}.${createHash("sha256").update(new Uint8Array(await clip.arrayBuffer())).digest("hex")}`)
  .digest("base64url");

/** Given once the consent sentence is heard in a clip. It works for that clip and that visitor only. */
export async function permit(sessionId: string, clip: Blob, now = Date.now()): Promise<string> {
  const expires = now + GOOD_FOR;
  return `${expires}.${await signature(sessionId, expires, clip)}`;
}

/** Without this, anyone could send a recording of somebody else and have it speak. */
export async function permitted(token: string, sessionId: string, clip: Blob, now = Date.now()): Promise<boolean> {
  const [until, mac = ""] = token.split(".");
  const expires = Number(until);
  if (!Number.isSafeInteger(expires) || expires < now) return false;
  const right = Buffer.from(await signature(sessionId, expires, clip)), given = Buffer.from(mac);
  return right.length === given.length && timingSafeEqual(right, given);
}

export interface Voiced { mime: string; data: string; sample: boolean }

/** A line as sound: in your copied voice with a clip, and in a ready-made one without. */
export async function voiced(line: string, clip: Blob | null): Promise<Voiced> {
  if (!clip) {
    const { mime, bytes, sample } = await speak(line, "hi-IN");
    return { mime, data: Buffer.from(bytes).toString("base64"), sample };
  }
  if (!isLive()) return { mime: "audio/wav", data: Buffer.from(encode()).toString("base64"), sample: true };
  const form = new FormData();
  form.set("ref_audio", clip, "me.wav");
  form.set("text", line);
  form.set("language_code", "hi-IN");
  form.set("output_audio_codec", "mp3");
  const { audio_b64 } = await ask("voice-clone", `${BASE}/voices/clone`, z.object({ audio_b64: z.string().min(100) }),
    { headers: modelKey(), body: form, timeoutMs: 20_000 });
  return { mime: "audio/mpeg", data: audio_b64, sample: false };
}
