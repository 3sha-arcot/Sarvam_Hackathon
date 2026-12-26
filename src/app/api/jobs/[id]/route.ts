import type { NextRequest } from "next/server";
import { itemId } from "@/db/bodies";
import { answer } from "@/db/errors";
import { advance, cancelJob, view } from "@/db/jobs";
import { getVisitor } from "@/db/session";

type Context = RouteContext<"/api/jobs/[id]">;

/** How a job is going. Asking also moves it on, so nothing runs when nobody is looking. */
export const GET = (req: NextRequest, ctx: Context) => answer(async () =>
  view(await advance(await getVisitor(req), itemId((await ctx.params).id))));

export const DELETE = (req: NextRequest, ctx: Context) => answer(async () =>
  cancelJob(await getVisitor(req), itemId((await ctx.params).id)));
