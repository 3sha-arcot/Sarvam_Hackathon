import type { NextRequest } from "next/server";
import { z } from "zod";
import { LANGS } from "@/core/languages";
import { spokenReview } from "@/core/spoken-review";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { requireExtras } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { speak } from "@/voice/tts";

const Review = z.strictObject({
  lang: z.enum(LANGS), name: z.string().trim().min(1).max(60),
  title: z.string().trim().min(1).max(80), due: z.iso.date().nullable(),
});

// An unapproved draft should never produce a stored audio artifact.
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { lang, name, title, due } = Review.parse(await req.json());
  const text = spokenReview(lang, name, title, due);
  if (!text) throw new UserError(400, "Choose a supported voice.");
  try {
    const clip = await paid(who, "tts", Math.max(0.2, text.length / 1500), () => speak(text, lang));
    return { text, sample: clip.sample, url: `data:${clip.mime};base64,${Buffer.from(clip.bytes).toString("base64")}` };
  } catch (err) { throw explain(err, "You can still review the fields and save."); }
});
