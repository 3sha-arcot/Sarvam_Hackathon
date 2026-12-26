import type { NextRequest } from "next/server";
import { answer } from "@/db/errors";
import { reserveCall } from "@/db/limits";
import { getSession } from "@/db/session";
import { CallBody } from "@/voice/bodies";

/** Books one call. The planner must have asked for it. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  const { taskId, typed } = CallBody.parse(await req.json());
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? ""; // Vercel sets this, so it can't be faked
  return reserveCall(id, taskId, ip, { typed });
});
