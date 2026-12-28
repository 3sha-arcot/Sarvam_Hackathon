import type { NextRequest } from "next/server";
import { z } from "zod";
import { LANGS } from "@/core/languages";
import { answer } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { startRoom } from "@/db/rooms";

export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  const { goal, lang } = z.strictObject({ goal: z.uuid().nullable(), lang: z.enum(LANGS) }).parse(await req.json());
  return { token: await startRoom(who.id, goal, lang) };
});
