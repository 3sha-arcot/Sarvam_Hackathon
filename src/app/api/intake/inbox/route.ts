import type { NextRequest } from "next/server";
import { answer } from "@/db/errors";
import { readInbox } from "@/db/inbox";
import { getSession } from "@/db/session";
import { requireExtras } from "@/db/store";

export const GET = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  requireExtras();
  return readInbox(id);
});
