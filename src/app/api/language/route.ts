import type { NextRequest } from "next/server";
import { LanguageBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { translated } from "@/db/handover";
import { getVisitor } from "@/db/session";
import { requireExtras } from "@/db/store";
import { explain, paid } from "@/db/usage";
import { detect, inRoman } from "@/understand/translate";

/** Helps you read something. What it returns is never saved as what somebody said. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { text, from, to } = LanguageBody.parse(await req.json());
  try {
    if (to === "detect") return { language: await paid(who, "detect", 1, () => detect(text)) };
    if (to === "roman") return { text: await paid(who, "translate", text.length / 1000, () => inRoman(text, from)), warnings: [], sample: false };
    return await translated(who, text, from, to);
  } catch (err) {
    throw explain(err, "The original words are still here.");
  }
});
