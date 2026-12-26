import type { NextRequest } from "next/server";
import { itemId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { readInbox, removeSource } from "@/db/inbox";
import { one } from "@/db/items";
import { getSession, getVisitor } from "@/db/session";
import { store, type StoredFile } from "@/db/store";

type Context = RouteContext<"/api/intake/sources/[id]">;

/** Shows you your own file. The type comes from its contents, so it can't run as a web page. */
export async function GET(req: NextRequest, ctx: Context) {
  let file: StoredFile | null = null;
  const res = await answer(async () => {
    const { id } = await getSession(req);
    const source = await one(id, "source", itemId((await ctx.params).id));
    file = await store().getFile(id, source.id);
    if (!file) throw new UserError(404, "That file isn't here any more.");
    return null;
  });
  if (!res.ok || !file) return res;
  const { bytes, mime } = file as StoredFile;
  return new Response(bytes, { headers: {
    "content-type": mime, "x-content-type-options": "nosniff", "cache-control": "private, no-store", "content-disposition": "inline",
  } });
}

export const DELETE = (req: NextRequest, ctx: Context) => answer(async () => {
  const { id } = await getVisitor(req);
  await removeSource(id, itemId((await ctx.params).id));
  return readInbox(id);
});
