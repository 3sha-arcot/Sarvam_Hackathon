import type { NextRequest } from "next/server";
import { answer } from "@/db/errors";
import { summaryHtml } from "@/db/export";
import { getSession } from "@/db/session";

/** Your promises and what backs them up, as a page you can keep or print. */
export async function GET(req: NextRequest) {
  let html = "";
  const res = await answer(async () => { html = await summaryHtml((await getSession(req)).id); return null; });
  return res.ok ? new Response(html, { headers: {
    "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="kal-pakka.html"',
    "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
  } }) : res;
}
