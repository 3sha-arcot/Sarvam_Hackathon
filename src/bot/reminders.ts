import "server-only";
import { briefFacts, briefText } from "@/core/brief";
import { accounts, savedBoard, type Account } from "@/db/accounts";
import { indianToday } from "@/db/clock";
import { upToDate } from "@/db/session";
import { SNOOZES } from "@/core/pet-copy";
import { getSnapshot, getState } from "@/db/state";
import { say } from "./telegram";

const LATE = 6 * 3600_000; // something older than this isn't worth a ring
const MORNING = { from: 9, to: 12 };

/** The hour of the day in India. */
const hourIn = (now: Date) => Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hourCycle: "h23" }).format(now));

/** What this chat should get now. Each thing is sent once. */
async function ring(account: Account, now: Date): Promise<number> {
  const chat = account.telegramChat!;
  const sent = new Set(account.bot.sent ?? []);
  const before = sent.size;
  try {
    for (const r of account.pet?.reminders ?? []) {
      const key = `r:${r.id}:${r.due}`;
      if (r.due > now.getTime() || now.getTime() - r.due > LATE || sent.has(key)) continue;
      const saved = r.taskId ? await savedBoard(account) : null;
      const task = saved && (await getSnapshot(saved)).tasks.find((t) => t.id === r.taskId);
      if (!task || task.status === "open") { // you may have answered it already
        await say(chat, `⏰ ${r.text}`, [[task ? ["Answer it", `answer:${task.id}`] : ["Ho gaya ✅", `rang:${r.id}`], (r.snoozes ?? 0) < SNOOZES ? ["10 min aur", `later:${r.id}`] : ["Rehne do", `drop:${r.id}`]]]);
      }
      sent.add(key);
    }

    const morning = `m:${indianToday(now)}`, hour = hourIn(now);
    const board = !sent.has(morning) && hour >= MORNING.from && hour < MORNING.to ? await savedBoard(account) : null;
    if (board) {
      await upToDate(board, await getSnapshot(board));
      const facts = briefFacts(await getState(board));
      if (facts.yours || facts.dueToday.length || facts.overdue.length) await say(chat, `Good morning.\n${briefText(facts, "en-IN")}\n\n/today for buttons.`);
      sent.add(morning);
    }
  } finally { // what did go out must not go out again, even if a later one failed
    if (sent.size > before) {
      const fresh = await accounts().find("id", account.id); // a message handled meanwhile isn't forgotten
      if (fresh) await accounts().update(account.id, { bot: { ...fresh.bot, sent: [...sent].slice(-100) } });
    }
  }
  return sent.size - before;
}

export async function tick(now = new Date()): Promise<{ sent: number; failed: number }> {
  let sent = 0, failed = 0;
  for (const account of await accounts().withTelegram()) {
    await ring(account, now).then((n) => { sent += n; }, (err) => { // one blocked chat doesn't stop the rest
      failed++;
      console.error("A reminder wasn't sent:", err instanceof Error ? err.message : "unknown error");
    });
  }
  return { sent, failed };
}
