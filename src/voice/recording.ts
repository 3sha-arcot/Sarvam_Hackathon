import "server-only";
import { UserError } from "@/db/errors";
import { readWav, writeWav } from "@/understand/wav";

const MAX_BYTES = 29 * 16000 * 2 + 44;

/** A short spoken reply, sent with the speaker's yes. Only its mono samples are kept. */
export async function recording(req: Request): Promise<Blob> {
  if (Number(req.headers.get("content-length")) > MAX_BYTES + 4096) throw new UserError(413, "Try a shorter reply.");
  const form = await req.formData().catch(() => { throw new UserError(400, "Please record a reply."); });
  const audio = form.get("audio");
  if (form.get("consent") !== "yes" || !(audio instanceof Blob) || audio.type !== "audio/wav" || audio.size > MAX_BYTES) {
    throw new UserError(400, "Please record a short WAV reply and approve transcription.");
  }
  const sound = readWav(await audio.arrayBuffer().catch(() => new ArrayBuffer(0)));
  if (!sound || sound.rate !== 16000 || sound.samples.length < 3200 || !sound.samples.some((s) => Math.abs(s) > 32)) {
    throw new UserError(422, "No clear speech. Record again or type.");
  }
  // Re-encoding discards any unrelated chunks and browser metadata.
  return writeWav(sound);
}
