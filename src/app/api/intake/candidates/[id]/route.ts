import type { NextRequest } from "next/server";
import { CandidateBody, itemId } from "@/db/bodies";
import { answer } from "@/db/errors";
import { accept, reject } from "@/db/inbox";
import { getVisitor } from "@/db/session";
import { getState } from "@/db/state";

/** You say yes or no to one thing we found. Yes uses the same checks as adding a promise by hand. */
export const POST = (req: NextRequest, ctx: RouteContext<"/api/intake/candidates/[id]">) => answer(async () => {
  const { id } = await getVisitor(req);
  const body = CandidateBody.parse(await req.json());
  const candidate = itemId((await ctx.params).id);
  if (body.do === "accept") return accept(id, candidate, body);
  await reject(id, candidate, body.version);
  return getState(id);
});
