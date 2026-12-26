import { createHash, randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { accountsOn } from "@/db/accounts";

/** Sends the browser to Google, through Supabase Auth. The code that comes back only works with our cookie. */
export function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  if (!accountsOn()) return Response.redirect(`${origin}/board`);
  const verifier = randomBytes(48).toString("base64url");
  const back = `${origin}/api/auth/callback`;
  const url = process.env.SUPABASE_URL;
  // Without a database, on a developer's computer, there is a made-up account to work with.
  const to = !url ? `${back}?code=dev` : `${url}/auth/v1/authorize?${new URLSearchParams({
    provider: "google", redirect_to: back,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"), code_challenge_method: "s256",
  })}`;
  return new Response(null, { status: 302, headers: {
    location: to,
    "set-cookie": `kp_pkce=${verifier}; Path=/api/auth; Max-Age=600; HttpOnly; SameSite=Lax` +
      (process.env.NODE_ENV === "production" ? "; Secure" : ""),
  } });
}
