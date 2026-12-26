import type { NextRequest } from "next/server";
import { itemId } from "@/db/bodies";
import { answer, UserError } from "@/db/errors";
import { one } from "@/db/items";
import { getSession } from "@/db/session";
import { store, type StoredFile } from "@/db/store";

/** Sound we made for this board. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/media/audio/[id]">) {
  let file: StoredFile | null = null;
  const res = await answer(async () => {
    const { id } = await getSession(req);
    file = await store().getFile(id, (await one(id, "artifact", itemId((await ctx.params).id))).id);
    if (!file) throw new UserError(404, "That sound isn't here any more.");
    return null;
  });
  if (!res.ok || !file) return res;
  const { bytes, mime } = file as StoredFile;
  return new Response(bytes, { headers: { "content-type": mime, "x-content-type-options": "nosniff", "cache-control": "private, max-age=3600" } });
}
