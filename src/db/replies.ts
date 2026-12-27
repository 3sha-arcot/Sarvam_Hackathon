import "server-only";
import type { CallResult, Task, Understanding } from "@/contracts/types";
import { asksToStop, CALL_WORDS } from "@/core/call-words";
import { addDays, resolveDate } from "@/core/dates";
import { toLang } from "@/core/languages";
import type { Need, Needs, Replies, ReplyLink, ReplyPageView } from "@/core/reply-types";
import { sayDay } from "@/core/reply-words";
import { NO_DAY } from "@/understand/day";
import { SAID_NOTHING, understand } from "@/understand/understand";
import { isLive } from "@/voice/sarvam";
import { applyReply } from "./apply";
import { TWO_DAYS } from "./clock";
import { finishCall, getCall } from "./calls";
import { UserError } from "./errors";
import { add, all, byKey, commit, edit, type Of } from "./items";
import { reserveCall } from "./limits";
import { open, seal } from "./reply-token";
import { upToDate } from "./session";
import { findTask, getSnapshot, getState } from "./state";
import { hasExtras, store } from "./store";
import { explain, paid } from "./usage";

// A link the owner sends to the person they're waiting for. They answer it without an account.
// Making the link is that day's contact. What they answer changes nothing until the owner says so.

export const repliesOn = () => process.env.REPLY_LINKS === "1" && hasExtras();

export function requireReplies(): void {
  if (!repliesOn()) throw new UserError(503, "This isn't set up here yet.");
}

const localizedQuestion = (task: string, language: string) => {
  const tag = toLang(language);
  return tag && tag !== "hi-IN" && tag !== "en-IN"
    ? CALL_WORDS[tag].when.replace("{task}", () => task) : null;
};
const english = (language: string) => language === "en-IN";
const question = (task: string, language: string) => localizedQuestion(task, language) ?? (english(language)
  ? `Hello. When will “${task}” be done?` : `Namaste. “${task}” ka kaam kab tak ho jayega?`);
const invite = (name: string | null, task: string, url: string, language: string, day: string | null) => {
  const ask = localizedQuestion(task, language);
  if (ask) return [ask, ...(day ? [`Is ${day} possible?`] : []), url].join("\n");
  return english(language)
    ? `Hello${name ? ` ${name}` : ""}, a quick question about “${task}”${day ? `: could it be done by ${day}?` : "."} You can answer here, by typing or speaking: ${url}`
    : `Namaste${name ? ` ${name} ji` : ""}, “${task}” ke baare mein ek chhota sawaal${day ? `: kya yeh ${day} tak ho sakta hai?` : "."} Yahan jawab dein, likhkar ya bolkar: ${url}`;
};

const urlFor = (site: string, sessionId: string, record: Of<"reply">) =>
  new URL(`/r/${seal({ sessionId, callId: record.id, expires: Date.parse(record.data.expires) })}`, site).href;

/** A link that's still good for this task, or a new one. A new one counts as today's contact. */
export async function makeLink(sessionId: string, taskId: string, ip: string, site: string, proposed?: string): Promise<ReplyLink> {
  const waiting = (await all(sessionId, "reply", { taskId }))
    .find((r) => r.state === "sent" && r.data.expires > new Date().toISOString());
  if (proposed) {
    const { today } = await getSnapshot(sessionId);
    checkDay(proposed, today);
    if (waiting && waiting.data.proposed !== proposed) throw new UserError(409, "A link is already waiting for a reply.");
  }
  let record = waiting;
  if (!record) {
    const { callId } = await reserveCall(sessionId, taskId, ip, { typed: true });
    const data = { ...(proposed && { proposed }), expires: new Date(Date.now() + TWO_DAYS * 1000).toISOString(), repliedOn: null };
    await commit(sessionId, [], [add("reply", data, { id: callId, key: callId, taskId, state: "sent" })]);
    record = (await byKey(sessionId, "reply", callId))!;
  }
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  const next = s.tasks.find((t) => t.blockedBy === taskId && t.status === "open" && t.owner === "contact")?.title ?? null;
  const { variables } = await getCall(sessionId, record.id);
  const url = urlFor(site, sessionId, record);
  const language = variables.language ?? "hi-IN";
  const { proposed: asked } = record.data;
  return { url, language, next, message: invite(task.contactName, task.title, url, language, asked ? sayDay(asked) : null) };
}

/** The day they spoke of, counted from today, however long you took to look. */
function fromToday(u: Understanding, saidOn: string, today: string): Understanding {
  const date = resolveDate(u.day, saidOn);
  const inDays = date && date >= today ? Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000) : null;
  return { ...u, day: inDays === null ? NO_DAY : { word: null, inDays, dayOfMonth: null, tense: "future" } };
}

export async function listReplies(sessionId: string): Promise<Replies> {
  if (!repliesOn()) return { enabled: false, waiting: [], needs: [], sent: [] };
  const state = await getState(sessionId);
  const openTask = (id: string | null) => state.tasks.find((t) => t.id === id && t.status === "open");
  const waiting: Replies["waiting"] = [], needs: Replies["needs"] = [], sent: string[] = [];
  for (const r of await all(sessionId, "reply")) {
    const task: Task | undefined = openTask(r.taskId);
    if (!task) continue;
    if (r.state === "sent") {
      if (r.data.expires > new Date().toISOString()) sent.push(task.id);
      continue;
    }
    const call = await store().loadCall(sessionId, r.id);
    const need = r.data.settled ? null : r.data.need ?? null;
    if (need && call?.result?.outcome === "save_new_date" && !openTask(task.blockedBy)) needs.push({ ...need, callId: r.id, task });
    if (call?.result?.outcome !== "check_with_you") continue; // you've dealt with it
    const understanding = fromToday(call.result.understanding, r.data.repliedOn ?? state.today, state.today);
    const result: CallResult = { callId: r.id, ...call.result, understanding, state };
    waiting.push({ task, result, need, language: r.data.language ?? null });
  }
  return { enabled: true, waiting, needs, sent };
}

/** You've seen what they still need, and put it on the board or decided it's fine. */
export async function settleNeed(sessionId: string, callId: string): Promise<void> {
  requireReplies();
  const record = await byKey(sessionId, "reply", callId);
  if (!record?.data.need) throw new UserError(404, "We couldn't find that. It may have been removed.");
  if (!record.data.settled) await commit(sessionId, [], [edit(record, { data: { ...record.data, settled: true } })]);
}

/** Everything a token leads to. A link we didn't make, or whose board is gone, leads nowhere. */
async function follow(token: string) {
  requireReplies();
  const gone = () => new UserError(404, "This link doesn't work any more.");
  const sealed = open(token);
  if (!sealed) throw gone();
  const { sessionId, callId } = sealed;
  const found = await store().load(sessionId);
  const call = found && await store().loadCall(sessionId, callId);
  if (!found || !call) throw gone();
  const today = await upToDate(sessionId, found); // "kal" is counted from the day they answer
  const snapshot = await getSnapshot(sessionId);
  const task = findTask(snapshot, call.taskId);
  const record = await byKey(sessionId, "reply", callId);
  if (!record) throw gone();
  const { variables } = await getCall(sessionId, callId);
  const language = variables.language ?? "hi-IN";
  const stopped = snapshot.contacts.some((c) => c.id === task.contactId && c.doNotCall);
  const state: ReplyPageView["state"] = stopped ? "stopped" : call.endedAt ? "sent" : task.status !== "open" ? "closed"
    : sealed.expires < Date.now() ? "expired" : "open";
  const view: ReplyPageView = { state, task: task.title, question: question(task.title, language), language, sample: snapshot.kind !== "own" };
  if (state === "open") view.today = today;
  if (state === "open" && record.data.proposed) view.offer = { day: record.data.proposed, today };
  return { sessionId, task, record, today, view };
}

export const lookAt = async (token: string): Promise<ReplyPageView> => (await follow(token)).view;

/** The board an open link belongs to, for counting what a voice note costs. */
export async function openLink(token: string) {
  const found = await follow(token);
  if (found.view.state !== "open") throw new UserError(409, "This link has already been used, or has run out.");
  return found;
}

function checkDay(date: string, today: string) {
  if (date < today || date > addDays(today, 60)) throw new UserError(400, "Choose today or a day in the next 60 days.");
}

/** A day they picked, and what they may still be waiting for. */
export interface Picked { date: string; needs?: Needs; note?: string }

export async function sendReply(token: string, response: string | Picked, ip: string): Promise<void> {
  const { sessionId, task, record, today, view } = await openLink(token);
  const picked = typeof response === "string" ? null : response.date;
  if (picked) checkDay(picked, today);
  const need: Need | null = typeof response !== "string" && response.needs ? { needs: response.needs, note: response.note || null } : null;
  const text = typeof response === "string" ? response : sayDay(response.date);
  const stops = need?.note && asksToStop(need.note) ? need.note : null; // "don't call me" counts wherever they write it
  const turns = [{ who: "agent" as const, text: view.question }, { who: "contact" as const, text }];
  const language = toLang(view.language) ?? undefined;
  const read = () => understand({ task: task.title, lastPromise: null, turns, today, language });
  // "Don't message me" is obeyed for free, even when today's budget is spent.
  // Only an explicit date choice uses this path. Free text still goes through understanding.
  const u: Understanding = stops ? { ...SAID_NOTHING, reply: "opt_out", quote: stops } : picked ? {
    ...SAID_NOTHING, reply: "firm", stuckWith: "contact", quote: text,
    day: { ...NO_DAY, tense: "future", inDays: (Date.parse(picked) - Date.parse(today)) / 86400000 },
  } : asksToStop(text) || !isLive() ? await read()
    : await paid({ sessionId, ip }, "read", 1, read).catch((err) => { throw explain(err, "Please try again in a while."); });
  // Unsure on purpose: the owner checks every answer. An opt-out is obeyed either way.
  await finishCall(sessionId, record.id, {
    turns, understanding: u.reply === "opt_out" ? u : { ...u, p: 0, stuckP: 0 },
    ...(u.reply !== "opt_out" && { detail: "They answered your link. Check what we understood." }),
  });
  await commit(sessionId, [], [edit(record, { state: "answered", data: { ...record.data, language, repliedOn: today, ...(need && !stops && { need }) } })]);
}

/** "Don't contact me again." It works even after the link has run out or been answered. */
export async function stopContact(token: string): Promise<void> {
  const { sessionId, task, view } = await follow(token);
  if (view.state === "stopped") return;
  await applyReply(sessionId, task.id, { ...SAID_NOTHING, reply: "opt_out", quote: "Don't contact me again" });
}
