import type { NextRequest } from "next/server";
import { tick } from "@/bot/reminders";
import { telegramOn } from "@/bot/telegram";
import { accountsOn } from "@/db/accounts";
import { answer } from "@/db/errors";
import { matches } from "../secret";

/** Sends what's due. A timer calls this every minute: see supabase/cron_telegram.sql. */
export async function POST(req: NextRequest) {
  if (!accountsOn() || !telegramOn()) return new Response(null, { status: 404 });
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? null;
  if (!matches(given, process.env.CRON_SECRET)) return new Response(null, { status: 401 });
  return answer(() => tick());
}
