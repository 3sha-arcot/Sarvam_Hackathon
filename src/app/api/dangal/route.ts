// Bahana Dangal: one whole fight per request. It never reads or changes a board, and it contacts nobody.
// SARVAM_OFF=dangal switches it off without touching anything else.
import type { NextRequest } from "next/server";
import { z } from "zod";
import { cleanAbout, MAX_ABOUT, ownVillain, VILLAINS } from "@/core/dangal";
import { indianToday } from "@/db/clock";
import { answer, UserError } from "@/db/errors";
import { getVisitor } from "@/db/session";
import { hasExtras, requireExtras, store } from "@/db/store";
import { explain, isOff, paid } from "@/db/usage";
import { fight } from "@/understand/villain";
import { isLive } from "@/voice/sarvam";

/**
 * Sarvam allows 60 chat requests a minute for the whole site, and a fight uses about 5. This many fights leave
 * room for real calls. Past it the page replays a saved fight, and says so.
 */
const FIGHTS_A_MINUTE = 9;

const Body = z.union([
  z.object({ villain: z.enum(VILLAINS.map((v) => v.id)) }).strict(),
  z.object({ about: z.string().max(MAX_ABOUT * 2) }).strict(),
]);

export const GET = () => answer(async () => ({ on: hasExtras() && !isOff("dangal"), sample: !isLive() }));

export const POST = (req: NextRequest) => answer(async () => {
  const who = await getVisitor(req);
  requireExtras();
  const body = Body.parse(await req.json());
  let villain = "villain" in body ? VILLAINS.find((v) => v.id === body.villain)! : null;
  if (!villain) {
    const about = cleanAbout((body as { about: string }).about);
    if (!about) throw new UserError(400, "Describe your villain in a few words.");
    villain = ownVillain(about);
  }
  const play = async () => {
    // Counted after this fight has its own place. Six arrive at once, and each of them used to see an empty ring.
    const lately = isLive() ? await store().usedByAll(new Date(Date.now() - 60_000).toISOString()) : null;
    if ((lately?.units.dangal ?? 0) > FIGHTS_A_MINUTE) throw new UserError(429, "The ring is full right now. Try again in a minute."); // and the place is given back
    return fight(villain, indianToday());
  };
  return paid(who, "dangal", 1, play).catch((e) => { throw explain(e, "Try this one again."); });
});
