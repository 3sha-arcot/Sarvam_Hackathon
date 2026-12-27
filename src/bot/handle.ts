import "server-only";
import { SNOOZES } from "@/core/pet-copy";
import { z } from "zod";
import { briefFacts, briefText } from "@/core/brief";
import type { Snapshot } from "@/core/changes";
import type { TaskDraft } from "@/contracts/types";
import { accounts, savedBoard, type Account, type BotState } from "@/db/accounts";
import { addTask, answerTask, markDone } from "@/db/apply";
import { DraftBody } from "@/db/bodies";
import { UserError } from "@/db/errors";
import { upToDate } from "@/db/session";
import { getSnapshot, getState } from "@/db/state";
import { explain, paid } from "@/db/usage";
import { draftTask } from "@/understand/draft";
import { transcribe } from "@/understand/transcribe";
import { download, say, telegram, type Buttons } from "./telegram";

// The owner's own chat with Kal Pakka. It only ever writes to the person whose board it is.

const Chat = z.object({ id: z.number(), type: z.string() });
export const Update = z.object({
  update_id: z.number(),
  message: z.object({
    chat: Chat, text: z.string().max(4096).optional(),
    voice: z.object({ file_id: z.string(), duration: z.number(), file_size: z.number().optional() }).optional(),
  }).optional(),
  callback_query: z.object({ id: z.string(), data: z.string().max(64).optional(), message: z.object({ chat: Chat }).optional() }).optional(),
});
export type Update = z.infer<typeof Update>;

const MAX_VOICE_SECONDS = 30; // longer needs cutting, which we can't do to this kind of file
const day = (date: string) => new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));

const HELP = `Tell me a promise, typed or as a short voice note:
“Tailor: blouse parso tak pakka”
I'll show you what I understood, and save it only if you say so.

/today  what needs you
/list  everything open
/stop  disconnect this chat`;

interface Ready { account: Account; chat: string; board: string; today: string; remember: (bot: Partial<BotState>) => Promise<void> }

/** `site` is where the web app is, such as https://kal-pakka.vercel.app. */
export async function handle(update: Update, site: string): Promise<void> {
  const from = update.message?.chat ?? update.callback_query?.message?.chat;
  if (!from || from.type !== "private") return; // a group must never see somebody's board
  const chat = String(from.id);
  const press = update.callback_query;
  if (press) await telegram("answerCallbackQuery", { callback_query_id: press.id }).catch(() => {}); // stops the spinner
  const text = update.message?.text?.trim() ?? "";

  const code = text.match(/^\/start\s+([A-Za-z0-9_-]{16,64})$/)?.[1];
  if (code) return void await offerLink(chat, code);
  if (press?.data?.startsWith("link:")) return void await link(chat, press.data.slice(5));

  const account = await accounts().find("telegramChat", chat);
  if (!account) {
    if (press?.data === "no") return void await say(chat, "Okay, nothing was connected.");
    return void await say(chat, `This chat isn't connected to a board yet.\n\nOpen ${site}/help, sign in, and press “Connect Telegram”.`);
  }
  // Telegram sends an update again if it didn't hear from us, and after a quiet week its numbers start anywhere.
  if (update.update_id === account.bot.lastUpdate) return;
  let bot: BotState = { ...account.bot, lastUpdate: update.update_id };
  const remember = async (next: Partial<BotState>) => { bot = { ...bot, ...next }; await accounts().update(account.id, { bot }); };
  await remember({});

  const board = await savedBoard(account);
  if (!board) return void await say(chat, `Your board was deleted. Open ${site}/help and press “Open my board”, then try again.`);
  const snapshot = await getSnapshot(board);
  const me: Ready = { account, chat, board, today: await upToDate(board, snapshot), remember };

  try {
    if (press) return await pressed(me, press.data ?? "");
    if (update.message?.voice) return await voice(me, update.message.voice);
    if (!text) return void await say(chat, "I can read text and short voice notes.");
    if (text === "/stop") {
      await accounts().update(account.id, { telegramChat: null, bot: {} });
      return void await say(chat, "Disconnected. Your board stays as it is.");
    }
    if (text === "/today") return await today(me);
    if (text === "/list") return await list(me);
    if (text.startsWith("/")) return void await say(chat, HELP);
    if (bot.waiting?.kind === "answer") return await answer(me, bot.waiting.taskId, text);
    await draft(me, text);
  } catch (err) {
    await say(chat, explain(err, "Please try again, or use the site.").message);
  }
}

/** Anyone can send a code to the bot, so linking takes a second, deliberate tap. */
async function offerLink(chat: string, code: string) {
  const account = await accounts().find("linkCode", code);
  if (!account || !account.linkExpires || account.linkExpires < new Date().toISOString()) {
    return say(chat, "That link has expired. Press “Connect Telegram” on the site again.");
  }
  return say(chat, `Connect this chat to the Kal Pakka board of “${account.name}”?\n\nSay yes only if you just pressed “Connect Telegram” yourself. Whoever owns that board will see what you send here.`,
    [[["Yes, it's mine", `link:${code}`], ["No", "no"]]]);
}

async function link(chat: string, code: string) {
  const account = await accounts().find("linkCode", code);
  if (!account || !account.linkExpires || account.linkExpires < new Date().toISOString()) {
    return say(chat, "That link has expired. Press “Connect Telegram” on the site again.");
  }
  const other = await accounts().find("telegramChat", chat);
  if (other) await accounts().update(other.id, { telegramChat: null, bot: {} }); // one chat, one board
  await accounts().update(account.id, { telegramChat: chat, linkCode: null, linkExpires: null, bot: {} });
  return say(chat, `Connected. ${HELP}`);
}

async function draft(me: Ready, text: string) {
  if (text.length > 1000) return void await say(me.chat, "That's a bit long. Please keep it to a few sentences.");
  const who = { sessionId: me.board, ip: `telegram:${me.chat}` };
  const found = await paid(who, "read", 1, () => draftTask(text, me.today));
  if (!found.title) return void await say(me.chat, "I couldn't tell what the work is. Say who and what, like “Tailor: blouse parso tak pakka”.");
  const id = crypto.randomUUID().slice(0, 8); // an older "Yes" button mustn't save a newer promise
  await me.remember({ waiting: { kind: "draft", id, draft: found } });
  await say(me.chat, [`Work: ${found.title}`, `Who: ${found.contactName ?? "you"}`,
    `Promised: ${found.due ? day(found.due) : "no clear day"}`, "", "Save it to your board?"].join("\n"),
    [[["Yes, save it", `save:${id}`], ["No", "no"]]]);
}

async function voice(me: Ready, note: NonNullable<NonNullable<Update["message"]>["voice"]>) {
  if (note.duration > MAX_VOICE_SECONDS || (note.file_size ?? 0) > 4_000_000) {
    return void await say(me.chat, `Please keep a voice note under ${MAX_VOICE_SECONDS} seconds.`);
  }
  const who = { sessionId: me.board, ip: `telegram:${me.chat}` };
  const heard = await paid(who, "saaras", 1, async () =>
    transcribe(new File([await download(note.file_id)], "note.ogg", { type: "audio/ogg" })));
  if (!heard.text.trim()) return void await say(me.chat, "I couldn't hear any words. Please try again, or type it.");
  await say(me.chat, `I heard: “${heard.text.trim()}”`);
  if (me.account.bot.waiting?.kind === "answer") return void await answer(me, me.account.bot.waiting.taskId, heard.text.trim());
  await draft(me, heard.text.trim());
}

const open = (s: { tasks: Snapshot["tasks"] }) => s.tasks.filter((t) => t.status === "open");
const short = (title: string) => (title.length > 24 ? `${title.slice(0, 23)}…` : title);

async function today(me: Ready) {
  const state = await getState(me.board);
  const facts = briefFacts(state);
  const due = open(state).filter((t) => t.owner === "contact" && t.due !== null && t.due <= me.today);
  const mine = open(state).find((t) => t.owner === "you" && !t.answer);
  const buttons: Buttons = [
    ...(mine ? [[["Answer it", `answer:${mine.id}`] as [string, string]]] : []),
    ...due.slice(0, 5).map((t): Buttons[number] => [[`Done: ${short(t.title)}`, `done:${t.id}`]]),
  ];
  await say(me.chat, briefText(facts, "en-IN"), buttons.length ? buttons : undefined);
}

async function list(me: Ready) {
  const state = await getState(me.board);
  const tasks = open(state);
  if (!tasks.length) return void await say(me.chat, "Nothing is open. Tell me a promise to keep an eye on.");
  const lines = tasks.slice(0, 15).map((t) =>
    `• ${t.title} (${t.owner === "you" ? "you" : t.contactName ?? "?"}): ${t.due ? day(t.due) : "no day yet"}`);
  await say(me.chat, lines.join("\n"),
    tasks.slice(0, 8).map((t) => (t.owner === "you" ? [[`Answer: ${short(t.title)}`, `answer:${t.id}`]] : [[`Done: ${short(t.title)}`, `done:${t.id}`]]) as Buttons[number]));
}

async function answer(me: Ready, taskId: string, text: string) {
  await me.remember({ waiting: null });
  await answerTask(me.board, taskId, text.slice(0, 300));
  await say(me.chat, "Saved. Whoever was waiting for this can go on.");
}

async function pressed(me: Ready, data: string) {
  const [what, id = ""] = data.split(":");
  if (what === "no") {
    await me.remember({ waiting: null });
    return void await say(me.chat, "Okay, nothing was saved.");
  }
  if (what === "keep") return void await say(me.chat, "Okay, it stays open.");
  if (what === "save") {
    const waiting = me.account.bot.waiting;
    if (waiting?.kind !== "draft" || waiting.id !== id) {
      return void await say(me.chat, "That one was already dealt with, or you've sent a newer promise since.");
    }
    await me.remember({ waiting: null });
    const draft = DraftBody.parse(waiting.draft as TaskDraft);
    await addTask(me.board, draft);
    return void await say(me.chat, "Saved to your board.");
  }
  if (what === "done") { // finishing can't be undone, so it asks once more
    const task = (await getState(me.board)).tasks.find((t) => t.id === id);
    if (!task || task.status !== "open") return void await say(me.chat, "That one is already closed.");
    return void await say(me.chat, `Is “${task.title}” really done? This closes it.`, [[["Yes, it's done", `yes:${id}`], ["Not yet", "keep"]]]);
  }
  if (what === "yes") {
    await markDone(me.board, id, true);
    return void await say(me.chat, "Closed. Kal nahi, aaj!");
  }
  if (what === "answer") {
    const task = (await getState(me.board)).tasks.find((t) => t.id === id && t.owner === "you" && t.status === "open");
    if (!task) return void await say(me.chat, "That isn't waiting for you any more.");
    await me.remember({ waiting: { kind: "answer", taskId: id } });
    return void await say(me.chat, `${task.question ?? task.title}\n\nType your answer, or send a voice note.`, [[["Cancel", "no"]]]);
  }
  if (what === "rang" || what === "later" || what === "drop") { // a reminder of Pakku's
    const account = await accounts().find("id", me.account.id);
    const pet = account?.pet, ring = pet?.reminders.find((r) => r.id === id);
    if (!pet || !ring) return void await say(me.chat, "That reminder is already gone.");
    const now = Date.now(), inTime = now - ring.due <= 2 * 60_000; // the same two minutes as on the site
    if (what === "later" && (ring.snoozes ?? 0) >= SNOOZES) { // an old message can still have the button
      return void await say(me.chat, "Do baar taal diya. Ab kar lein, ya rehne dein?", [[ring.taskId ? ["Answer it", `answer:${ring.taskId}`] : ["Ho gaya ✅", `rang:${id}`], ["Rehne do", `drop:${id}`]]]);
    }
    const reminders = what !== "later" ? pet.reminders.filter((r) => r.id !== id)
      : pet.reminders.map((r) => (r.id === id ? { ...r, from: now, due: now + 10 * 60_000, snoozes: (r.snoozes ?? 0) + 1 } : r));
    await accounts().update(me.account.id, { pet: { ...pet, reminders, at: now, ...(what === "rang" && inTime && { onTime: pet.onTime + 1 }) } });
    return void await say(me.chat, what === "rang" ? "Ho gaya! ✅" : what === "drop" ? "Theek hai, yaad nahi dilaunga." : "Theek hai, 10 minute aur.");
  }
}
