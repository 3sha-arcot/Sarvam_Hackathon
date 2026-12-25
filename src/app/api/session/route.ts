import type { NextRequest } from "next/server";
import { z } from "zod";
import { answer, UserError } from "@/db/errors";
import { sessionCookie, startStory } from "@/db/session";
import { getState } from "@/db/state";

const Body = z.object({
  kind: z.enum(["story", "game"]),
  role: z.enum(["tailor", "carpenter", "ac_mechanic"]).optional(),
});

/** Starts the sample story, or starts it again. */
export async function POST(req: NextRequest) {
  let id = "";
  const res = await answer(async () => {
    const { kind } = Body.parse(await req.json());
    if (kind === "game") throw new UserError(501, "The Bahana Challenge isn't ready yet."); // card A4
    id = await startStory();
    return getState(id);
  });
  if (res.ok) res.headers.append("set-cookie", sessionCookie(id));
  return res;
}
