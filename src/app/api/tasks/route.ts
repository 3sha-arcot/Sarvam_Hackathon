import type { NextRequest } from "next/server";
import { addTask } from "@/db/apply";
import { DraftBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";

/** Saves a promise after the user has checked it on screen. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  return addTask(id, DraftBody.parse(await req.json()));
});
