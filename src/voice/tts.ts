import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import { LANGUAGES, normalizeLocale, providerCode } from "../core/languages.ts";
import { ask, BASE, modelKey, ProviderError } from "../understand/provider.ts";
import { isLive } from "./sarvam.ts";
import { encode } from "./tone.ts";

export const VOICE_MODEL = "bulbul:v4-flash";
export const SPEAK_MAX = 1500; // about a minute and a half. Bulbul takes up to 2,500

const isSound = (b: Uint8Array) =>
  (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33); // MP3, with or without a tag

/** Reads some text aloud, as an MP3. In sample mode it's a short beep, and the screen says so. */
export async function speak(text: string, lang: Lang): Promise<{ mime: string; bytes: Uint8Array<ArrayBuffer>; sample: boolean }> {
  const locale = normalizeLocale(lang);
  const language = locale && providerCode(locale, "tts");
  const speaker = LANGUAGES[lang]?.voice;
  if (!language || !speaker) throw new ProviderError("bad_request", "tts");
  if (!text.trim() || text.length > SPEAK_MAX) throw new ProviderError("bad_request", "tts");
  if (!isLive()) return { mime: "audio/wav", bytes: encode(), sample: true };
  const { audios } = await ask("tts", `${BASE}/text-to-speech`, z.object({ audios: z.array(z.string().min(1)).min(1) }), {
    headers: modelKey(), timeoutMs: 45_000,
    body: { text, language_code: language, speaker, model: VOICE_MODEL, output_audio_codec: "mp3" },
  });
  const bytes = new Uint8Array(Buffer.concat(audios.map((a) => Buffer.from(a, "base64"))));
  if (bytes.length < 500 || !isSound(bytes)) throw new ProviderError("malformed", "tts");
  return { mime: "audio/mpeg", bytes, sample: false };
}
