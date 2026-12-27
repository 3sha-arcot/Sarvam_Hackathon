import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer } from "@/db/errors";
import { listReplies, makeLink, requireReplies } from "@/db/replies";
import { getSession, getVisitor } from "@/db/session";

/** Your reply links: what's been answered and waits for you. */
export const GET = (req: NextRequest) => answer(async () => listReplies((await getSession(req)).id));

/** You said yes to contacting them. Returns a link and a message to send yourself. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id, ip } = await getVisitor(req);
  requireReplies();
  const { taskId, proposed } = z.object({ taskId: z.uuid(), proposed: z.iso.date().optional() }).parse(await req.json());
  return makeLink(id, taskId, ip, req.nextUrl.origin, proposed);
});
