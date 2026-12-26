import type { NextRequest } from "next/server";
import { z } from "zod";
import { getAccount, SIGNED_IN } from "@/db/accounts";
import { answer, UserError } from "@/db/errors";
import { accountBoard, getSession, getVisitor, ownSite, sessionCookie, startStory } from "@/db/session";
import { getState } from "@/db/state";
import { hasExtras, requireExtras, store } from "@/db/store";

const Body = z.object({
  kind: z.enum(["story", "game", "own"]),
  role: z.enum(["tailor", "carpenter", "ac_mechanic"]).optional(),
  replace: z.boolean().optional(), // you saw what will be deleted, and said yes
});

/**
 * Starts the sample story, the game or an empty board. The board you had is deleted with everything on it,
 * unless it's the one saved to your account: that one waits for you.
 */
export async function POST(req: NextRequest) {
  let id = "", seconds: number | undefined;
  const res = await answer(async () => {
    ownSite(req); // or a link elsewhere could swap your board for an empty one
    const { kind, role, replace } = Body.parse(await req.json());
    if (kind === "game" && !role) throw new UserError(400, "Choose a role first.");
    if (kind === "own") requireExtras(); // the older database refuses this kind of board
    const before = await getSession(req).catch(() => null);
    const account = await getAccount(req);
    if (account && kind === "own") {
      if (replace && account.sessionId) await store().deleteSession(account.sessionId);
      id = await accountBoard(replace ? { ...account, sessionId: null } : account);
      seconds = SIGNED_IN;
    } else {
      const saved = !!before && before.id === account?.sessionId;
      if (before?.kind === "own" && !saved && !replace) {
        throw new UserError(409, "That would delete your own board. If you’re done with it, delete it in Settings first.");
      }
      id = await startStory(kind === "game" ? role : undefined, kind === "own");
      if (before && !saved && hasExtras()) await store().deleteSession(before.id);
    }
    return getState(id);
  });
  if (res.ok) res.headers.append("set-cookie", sessionCookie(id, seconds));
  return res;
}

/** Deletes your board now, with every file, translation and history line. */
export async function DELETE(req: NextRequest) {
  const res = await answer(async () => {
    requireExtras();
    await store().deleteSession((await getVisitor(req)).id);
    return { ok: true };
  });
  if (res.ok) res.headers.append("set-cookie", sessionCookie("", 0));
  return res;
}
