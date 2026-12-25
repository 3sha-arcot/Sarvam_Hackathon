import type { NextRequest } from "next/server";
import { linkTask } from "@/db/apply";
import { LinkBody } from "@/db/bodies";
import { answer } from "@/db/errors";
import { getSession } from "@/db/session";

/** The user approved contacting someone new, or agreed that the work is waiting for them. */
export const POST = (req: NextRequest) => answer(async () => {
  const { id } = await getSession(req);
  return linkTask(id, LinkBody.parse(await req.json()));
});
