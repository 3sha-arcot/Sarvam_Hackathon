import type { NextRequest } from "next/server";
import { z } from "zod";
import { NEEDS } from "@/core/reply-types";
import { answer } from "@/db/errors";
import { lookAt, sendReply, stopContact } from "@/db/replies";
import { ownSite, visitorIp } from "@/db/session";

// For the person who was sent the link. They have no account and no cookie: the token is all they have.

export const GET = (_req: NextRequest, ctx: RouteContext<"/api/reply/[token]">) =>
  answer(async () => lookAt((await ctx.params).token));

const Body = z.union([z.object({ stop: z.literal(true) }), z.strictObject({ text: z.string().trim().min(1).max(500) }), 
  z.strictObject({ date: z.iso.date(), needs: z.enum(NEEDS).optional(), note: z.string().trim().max(200).optional() })]);

export const POST = (req: NextRequest, ctx: RouteContext<"/api/reply/[token]">) => answer(async () => {
  ownSite(req);
  const { token } = await ctx.params;
  const body = Body.parse(await req.json());
  if ("stop" in body) await stopContact(token);
  else await sendReply(token, "date" in body ? body : body.text, visitorIp(req));
  return lookAt(token);
});
