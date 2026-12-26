import type { NextRequest } from "next/server";
import { telegramOn } from "@/bot/telegram";
import { accounts, accountsOn, getAccount, signedOutCookie } from "@/db/accounts";
import { answer, UserError } from "@/db/errors";
import { ownSite, sessionCookie } from "@/db/session";
import { store } from "@/db/store";

/** Whether you can sign in here, and who you are if you did. */
export const GET = (req: NextRequest) => answer(async () => {
  const account = await getAccount(req);
  return {
    enabled: accountsOn(),
    ...(accountsOn() && telegramOn() && { bot: true }),
    user: account && { id: account.id, name: account.name, telegram: !!account.telegramChat, pet: account.pet },
  };
});

/** Deletes the account, its board and its pet, here and in the sign-in service. */
export async function DELETE(req: NextRequest) {
  const res = await answer(async () => {
    ownSite(req);
    const account = await getAccount(req);
    if (!account) throw new UserError(401, "You're not signed in.");
    const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (url && key) { // Supabase Auth holds the Google name and email
      const gone = await fetch(`${url}/auth/v1/admin/users/${account.signInId}`, {
        method: "DELETE", headers: { apikey: key, authorization: `Bearer ${key}` }, cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      });
      if (!gone.ok && gone.status !== 404) throw new UserError(502, "We couldn't delete your account. Please try again.");
    }
    if (account.sessionId) await store().deleteSession(account.sessionId);
    await accounts().remove(account.id);
    return { ok: true };
  });
  if (res.ok) {
    res.headers.append("set-cookie", signedOutCookie());
    res.headers.append("set-cookie", sessionCookie("", 0));
  }
  return res;
}
