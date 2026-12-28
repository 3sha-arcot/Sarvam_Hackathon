// Khud Ko Call: hear, judge, answer, speak. It reads the board and never changes it.
// SARVAM_OFF=mirror switches it off without touching anything else.
import type { NextRequest } from "next/server";
import { z } from "zod";
import { answerTo, consentGiven, CONSENT_SECONDS, MAX_ASKS, opening, REASONS, SAMPLE_TOPIC, scripted } from "@/core/mirror";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { getState } from "@/db/state";
import { hasExtras, requireExtras } from "@/db/store";
import { explain, isOff, paid } from "@/db/usage";
import { dodgeTo, moveOf } from "@/understand/mirror";
import { transcribe } from "@/understand/transcribe";
import { permit, permitted, voiced, type Voiced } from "@/voice/mirror";
import { clearWav } from "@/voice/recording";
import { isLive } from "@/voice/sarvam";

const wav = (seconds: number) => seconds * 16_000 * 2 + 44;
/** A turn is at most this long, so both clips stay well under what our host accepts. */
const TURN_SECONDS = 25;
/** A clip can be 15 seconds at most. The screen stops a second early. */
const CLIP_MAX = wav(CONSENT_SECONDS + 1);

const Fields = z.object({
  step: z.enum(["consent", "open", "say"]),
  taskId: z.uuid().optional(),
  token: z.string().max(200).optional(),
  text: z.string().trim().min(1).max(300).optional(),
  before: z.string().max(200).default(""),
  reason: z.enum(REASONS).default("decide"),
  asks: z.coerce.number().int().min(0).max(MAX_ASKS - 1).default(0),
  told: z.enum(["true", "false"]).default("false"),
});

export const GET = () => answer(async () => ({ on: hasExtras() && !isOff("mirror"), sample: !isLive() }));

async function sound(form: FormData, name: string, max: number): Promise<Blob | null> {
  const file = form.get(name);
  if (file === null) return null;
  if (!(file instanceof Blob) || file.type !== "audio/wav" || file.size > max) throw new UserError(400, "Please record a shorter clip.");
  return clearWav(file);
}

/** The thing that's really waiting for you. Without a task it's a made-up one, and the screen says "Sample". */
async function topicOf(sessionId: string, taskId?: string): Promise<string> {
  if (!taskId) return SAMPLE_TOPIC;
  const task = (await getState(sessionId)).tasks.find((t) => t.id === taskId);
  if (!task || task.owner !== "you" || task.status !== "open") throw new UserError(404, "That isn't waiting for you any more.");
  return (task.question ?? task.title).slice(0, 100);
}

/** If the sound can't be made, the words still arrive and the call goes on. */
const spokenOr = (line: string, clip: Blob | null): Promise<Voiced | null> => voiced(line, clip).catch(() => null);

export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  if (Number(req.headers.get("content-length")) > CLIP_MAX + wav(TURN_SECONDS) + 8192) throw new UserError(413, "Try a shorter reply.");
  const form = await req.formData().catch(() => { throw new UserError(400, "Please try that again."); });
  const fields = Fields.parse(Object.fromEntries([...form].filter(([, value]) => typeof value === "string")));

  if (fields.step === "consent") {
    const clip = await sound(form, "ref", CLIP_MAX);
    if (!clip) throw new UserError(400, "Please record the sentence.");
    const { text } = await paid(who, "mirror", 1, () => transcribe(clip, { language: "hi-IN", ownLetters: true }))
      .catch((e) => { throw explain(e, "You can type instead."); });
    if (isLive() && !consentGiven(text)) throw new UserError(422, "We didn't hear the whole sentence. Read it once more, a little slower.");
    return { token: await permit(who.id, clip) };
  }

  const clip = await sound(form, "ref", CLIP_MAX);
  if (clip && !(await permitted(fields.token ?? "", who.id, clip))) {
    throw new UserError(403, "Read the permission sentence again, so we know this voice said yes.");
  }
  const topic = await topicOf(who.id, fields.taskId);

  if (fields.step === "open") {
    const line = opening(topic);
    const audio = await paid(who, "mirror", 1, () => spokenOr(line, clip)).catch((e) => { throw explain(e, "Please try again."); });
    return { line, audio };
  }

  const heardSound = await sound(form, "audio", wav(TURN_SECONDS));
  if (!heardSound && !fields.text) throw new UserError(400, "Say or type something.");
  return paid(who, "mirror", 1, async () => {
    const heard = heardSound ? (await transcribe(heardSound, { language: "hi-IN" })).text.slice(0, 300) : fields.text!;
    if (!heard.trim()) throw new UserError(422, "We couldn't hear that. Say it again, or type it.");
    const { move } = await moveOf({ job: topic, before: fields.before, line: heard });
    const { beat, talk, over } = answerTo({ asks: fields.asks, told: fields.told === "true" }, move);
    const line = (beat === "dodge" ? await dodgeTo(topic, heard) : null) ?? scripted(beat, fields.reason, talk.asks);
    return { heard, beat, line, audio: await spokenOr(line, clip), ...talk, over };
  }).catch((e) => { throw explain(e, "Please try again."); });
});
