import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer } from "@/db/errors";
import { listReplies, makeLink, requireReplies, settleNeed } from "@/db/replies";
import { getSession, getVisitor } from "@/db/session";

/** Your reply links: what's been answered and waits for you. */
export const GET = (req: NextRequest) => answer(async () => listReplies((await getSession(req)).id));

const Body = z.union([
  z.strictObject({ taskId: z.uuid(), proposed: z.iso.date().optional() }),
  z.strictObject({ settled: z.uuid() }),
]);

/** You said yes to contacting them. Returns a link and a message to send yourself.
 *  Or you've dealt with what they still need. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id, ip } = await getVisitor(req);
  requireReplies();
  const body = Body.parse(await req.json());
  if ("taskId" in body) return makeLink(id, body.taskId, ip, req.nextUrl.origin, body.proposed);
  await settleNeed(id, body.settled);
  return listReplies(id);
});
