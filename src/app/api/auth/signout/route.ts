import type { NextRequest } from "next/server";
import { signedOutCookie } from "@/db/accounts";
import { answer } from "@/db/errors";
import { ownSite, sessionCookie } from "@/db/session";

/** Forgets you on this device. Your board and pet stay in your account. */
export async function POST(req: NextRequest) {
  const res = await answer(async () => { ownSite(req); return { ok: true }; });
  if (res.ok) {
    res.headers.append("set-cookie", signedOutCookie());
    res.headers.append("set-cookie", sessionCookie("", 0));
  }
  return res;
}
