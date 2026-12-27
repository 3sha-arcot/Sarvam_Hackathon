import type { NextRequest } from "next/server";
import { z } from "zod";
import { accounts, getAccount } from "@/db/accounts";
import { answer, UserError } from "@/db/errors";
import { ownSite } from "@/db/session";

const word = z.string().max(20);
const Body = z.object({
  /** The `at` of the account's copy that this browser last saw. */
  base: z.number(),
  pet: z.object({
    at: z.number(), name: z.string().max(16), strip: word, paper: word, wear: word, size: word, voice: word,
    sound: z.boolean(), roam: z.boolean(), onTime: z.number().int().min(0).max(100_000),
    reminders: z.array(z.object({ id: z.string().max(60), text: z.string().max(80), from: z.number(), due: z.number(), taskId: z.uuid().optional(), snoozes: z.number().int().min(0).max(99).optional() })).max(30),
  }),
});

/** Saves your pet, unless it changed somewhere else since this browser last looked. */
export const PUT = (req: NextRequest) => answer(async () => {
  ownSite(req);
  const account = await getAccount(req);
  if (!account) throw new UserError(401, "You're not signed in.");
  const { base, pet } = Body.parse(await req.json());
  if (account.pet && account.pet.at > base) return { saved: false, pet: account.pet };
  await accounts().update(account.id, { pet });
  return { saved: true, pet };
});
