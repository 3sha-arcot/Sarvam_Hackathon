import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { botName, telegramOn } from "@/bot/telegram";
import { accounts, getAccount, type Account } from "@/db/accounts";
import { answer, UserError } from "@/db/errors";
import { ownSite } from "@/db/session";

async function mine(req: NextRequest): Promise<Account> {
  ownSite(req);
  const account = await getAccount(req);
  if (!account) throw new UserError(401, "You're not signed in.");
  if (!telegramOn()) throw new UserError(503, "Telegram isn't set up here yet.");
  return account;
}

/** A link that opens our bot, good once and for ten minutes. */
export const POST = (req: NextRequest) => answer(async () => {
  const account = await mine(req);
  const code = randomBytes(18).toString("base64url");
  await accounts().update(account.id, { linkCode: code, linkExpires: new Date(Date.now() + 10 * 60_000).toISOString() });
  const bot = await botName().catch(() => { throw new UserError(502, "Telegram didn't answer. Please try again."); });
  return { url: `https://t.me/${bot}?start=${code}` };
});

export const DELETE = (req: NextRequest) => answer(async () => {
  const account = await mine(req);
  await accounts().update(account.id, { telegramChat: null, linkCode: null, linkExpires: null, bot: {} });
  return { ok: true };
});
