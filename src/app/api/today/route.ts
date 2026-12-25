import type { NextRequest } from "next/server";
import { jumpTo } from "@/db/apply";
import { TodayBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";

/** The time jump. Everything after it runs through the same planner. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  return jumpTo(id, TodayBody.parse(await req.json()).date);
});
