import { after, type NextRequest } from "next/server";
import { handle, Update } from "@/bot/handle";
import { telegramOn } from "@/bot/telegram";
import { accountsOn } from "@/db/accounts";
import { matches } from "./secret";

/** Telegram calls this with each message. It's answered at once, and worked on afterwards, so it isn't sent twice. */
export async function POST(req: NextRequest) {
  if (!accountsOn() || !telegramOn()) return new Response(null, { status: 404 });
  if (!matches(req.headers.get("x-telegram-bot-api-secret-token"), process.env.TELEGRAM_WEBHOOK_SECRET)) {
    return new Response(null, { status: 401 });
  }
  const update = Update.safeParse(await req.json().catch(() => null));
  const site = req.nextUrl.origin;
  if (update.success) {
    after(() => handle(update.data, site).catch((err) => console.error("The bot failed:", err instanceof Error ? err.message : "unknown error")));
  }
  return Response.json({ ok: true }); // even for something we don't read, or Telegram sends it again
}
