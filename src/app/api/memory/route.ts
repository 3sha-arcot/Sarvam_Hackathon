import type { NextRequest } from "next/server";
import { QuestionBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { search } from "@/db/memory-search";
import { getVisitor } from "@/db/session";
import { getSnapshot } from "@/db/state";
import { requireExtras } from "@/db/store";

/** Finds what was said before, on this board only. */
export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const { question } = QuestionBody.parse(await req.json());
  return search(who, await getSnapshot(who.sessionId), question);
});
