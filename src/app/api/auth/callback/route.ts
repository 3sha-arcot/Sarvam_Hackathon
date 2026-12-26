import type { NextRequest } from "next/server";
import { z } from "zod";
import { accountCookie, accounts, accountsOn, SIGNED_IN } from "@/db/accounts";
import { accountBoard, boardCookie, sessionCookie } from "@/db/session";

const Signed = z.object({
  user: z.object({
    id: z.string().min(1),
    user_metadata: z.object({ full_name: z.string().optional(), name: z.string().optional() }).optional(),
  }),
});

/** Who Google says this is. Null if the code is used up, old, or was asked for by another browser. */
async function whoIs(code: string, verifier: string): Promise<{ id: string; name: string } | null> {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return code === "dev" ? { id: "dev", name: "Dev" } : null; // accountsOn() is false in production
  const res = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
    method: "POST", headers: { apikey: key, "content-type": "application/json" },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    cache: "no-store", signal: AbortSignal.timeout(10_000),
  });
  const found = res.ok ? Signed.safeParse(await res.json()) : null;
  if (!found?.success) return null;
  const { id, user_metadata: more } = found.data.user;
  return { id, name: (more?.full_name ?? more?.name ?? "").slice(0, 80) };
}

export async function GET(req: NextRequest) {
  const headers = new Headers({ location: `${req.nextUrl.origin}/board`, "cache-control": "no-store" });
  headers.append("set-cookie", "kp_pkce=; Path=/api/auth; Max-Age=0");
  try {
    const code = req.nextUrl.searchParams.get("code"), verifier = req.cookies.get("kp_pkce")?.value;
    const who = accountsOn() && code && verifier ? await whoIs(code, verifier) : null;
    if (!who) throw new Error("no account");
    let account = await accounts().find("signInId", who.id);
    if (!account) {
      account = { id: crypto.randomUUID(), signInId: who.id, name: who.name, sessionId: null, pet: null,
        telegramChat: null, linkCode: null, linkExpires: null, bot: {} };
      await accounts().create(account);
    }
    headers.append("set-cookie", accountCookie(account.id));
    headers.append("set-cookie", sessionCookie(await accountBoard(account, boardCookie(req)), SIGNED_IN));
  } catch (err) {
    console.error("Sign-in failed:", err instanceof Error ? err.message : "unknown error");
    headers.set("location", `${req.nextUrl.origin}/help?signin=failed`);
  }
  return new Response(null, { status: 302, headers });
}
