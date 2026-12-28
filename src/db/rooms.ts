import "server-only";
import type { Lang } from "@/contracts/extras";
import type { Change } from "@/core/changes";
import { answerChanges, replyChanges } from "@/core/changes";
import { advance, chain, earliest, type RoomData, type RoomView } from "@/core/room";
import { asksToStop } from "@/core/call-words";
import { addDays } from "@/core/dates";
import { MAX_CALLS } from "@/core/planner";
import { understand, SAID_NOTHING } from "@/understand/understand";
import { isLive } from "@/voice/sarvam";
import { askJson } from "@/understand/sarvam";
import { z } from "zod";
import { UserError } from "./errors";
import { add, commit, edit, newId, one, stale } from "./items";
import { open, seal } from "./reply-token";
import { getSnapshot } from "./state";
import { upToDate } from "./session";
import { requireExtras, type Write } from "./store";
import { isOff, paid } from "./usage";

export const roomsEnabled = () => !isOff("room") &&
  (process.env.NODE_ENV !== "production" || process.env.PANCHAYAT === "1");

function enabled() {
  requireExtras();
  if (!roomsEnabled())
    throw new UserError(503, "Panchayat is switched off.");
}

export async function startRoom(sessionId: string, goal: string | null, lang: Lang) {
  enabled();
  const s = await getSnapshot(sessionId);
  const path = goal ? chain(s.tasks, goal) : null;
  if (goal && !path) throw new UserError(409, "Choose a chain with one open job per worker.");
  const people = path?.people ?? [];
  if (people.some(t => t.calls >= MAX_CALLS || s.contacts.some(c => c.id === t.contactId && c.doNotCall) ||
    s.tasks.some(o => o.contactId === t.contactId && o.lastCall === s.today)))
    throw new UserError(409, "Someone in this chain has reached their contact limit. Try the sample room.");
  const guests = path ? people.map(t => ({ name: t.contactName || "Worker", job: t.title })) :
    [{ name: "Carpenter", job: "Kitchen cabinets" }, { name: "Electrician", job: "Wiring" }];
  const seats = [{ name: "Host", job: path ? path.decision?.question || path.decision?.title || "What do they need from you?" : "Where should the switches go?", lang, joined: true, sample: false },
    ...guests.map(g => ({ ...g, lang, joined: false, sample: false }))];
  const id = newId(), expires = Date.now() + 3600000;
  const invites = seats.map(() => newId());
  const data: RoomData = { expires, seats, invites, today: s.today, phase: "ask", turn: 1, lines: [],
    tasks: path?.decision ? [...people, path.decision] : people, demo: !path };
  await commit(sessionId, [], [add("room", data, { id }), ...invites.map((key, index) =>
    add("seat", { room: id, index }, { id: key }))], data.tasks);
  return seal({ sessionId, callId: invites[0], expires });
}

export async function enter(token: string, browser: string | undefined, owner: () => Promise<string>) {
  enabled();
  const key = open(token);
  if (!key || key.expires <= Date.now()) throw new UserError(410, "This room link is invalid or expired.");
  const { sessionId, callId } = key;
  const seat = await one(sessionId, "seat", callId);
  const me = seat.data.index;
  if ((!me && await owner() !== sessionId) || (seat.data.browser && seat.data.browser !== browser))
    throw new UserError(403, "This seat belongs to another browser.");
  const item = await one(sessionId, "room", seat.data.room);
  const r = item.data;
  if (r.expires <= Date.now() || r.invites[me] !== callId || r.seats[me].sample) throw stale();
  const mine = r.seats[me];
  if (me && mine.joined && !seat.data.browser) throw stale();
  function view(): RoomView {
    const links = me ? [] : r.invites.map((id, i) => i && !r.seats[i].joined ?
      "/room/" + seal({ sessionId, callId: id, expires: r.expires }) : "");
    const { phase, today, turn, seats, lines, demo, expires } = r;
    return { me, version: item.version, links, demo, expires, phase, today, turn, seats: mine.joined ? seats : [mine],
      lines: mine.joined ? lines : [], fake: !isLive() };
  }
  return { item, r, me, mine, sessionId, seat, view };
}

type Access = Awaited<ReturnType<typeof enter>>;
export async function changeRoom(a: Access, ip: string, body: {
  action: "join" | "stop" | "say" | "confirm" | "sample"; version: number; cursor?: number; lang?: Lang; text?: string; due?: string;
}) {
  const { r, me, mine, sessionId, item, seat } = a;
  const s = await getSnapshot(sessionId);
  const who = { sessionId, ip };
  const writes: Write[] = [];
  const changes: Change[] = [];
  const worker = r.tasks[me - 1];
  const stop = async () => {
    if (!me) throw stale();
    if (worker) {
      const result = replyChanges(s, worker, { ...SAID_NOTHING, reply: "opt_out" }, newId);
      changes.push(...result.changes);
    }
    r.phase = "stopped";
    // Never discard an opt-out if another participant just advanced the room.
    try { await commit(sessionId, changes, [edit(item, { data: r })]); }
    catch (err) {
      if (!(err instanceof UserError) || err.status !== 409) throw err;
      const fresh = await one(sessionId, "room", item.id);
      await commit(sessionId, changes, [edit(fresh, { data: { ...fresh.data, phase: "stopped" } })]);
    }
  };
  if (body.action === "stop" || (me && body.action === "say" && mine.joined && asksToStop(body.text ?? ""))) return stop();
  // Joining changes attendance but never advances the conversation. A reply
  // must still match the exact turn, even if the same person speaks twice.
  const sameTurn = body.action === "say" && body.cursor === r.lines.length;
  if ((item.version !== body.version && !sameTurn && body.action !== "join") || ["confirmed","stopped"].includes(r.phase) ||
    await upToDate(sessionId, s) !== r.today) throw stale();
  let cookie: string | undefined;
  if (body.action === "join") {
    if (!me || mine.joined || !body.lang) throw stale();
    mine.joined = true;
    mine.lang = body.lang;
    cookie = newId();
    writes.push(edit(seat, { data: { ...seat.data, browser: cookie } }));
    if (worker) writes.push(add("room_join", { day: s.today }, { taskId: worker.id }));
  } else if (body.action === "confirm") {
    if (me || r.phase !== "review") throw stale();
    if (!r.demo) for (const l of r.lines) {
      if (!l.seat) {
        const decision = r.tasks.find(t => t.owner === "you");
        if (decision) changes.push(...answerChanges(s, decision, l.text));
        else changes.push({ do: "set_task", id: r.tasks[(r.askedBy ?? r.seats.length - 1) - 1].id, set: { answer: l.text } });
      } else if (l.due) {
        const taskId = r.tasks[l.seat - 1].id;
        changes.push({ do: "set_task", id: taskId, set: { due: l.due } },
          { do: "add_promise", promise: { id: newId(), taskId, words: l.text, saidOn: r.today, due: l.due, kept: null } });
      }
    }
    r.phase = "confirmed";
  } else {
    if (!mine.joined || r.lines.length >= 60) throw stale();
    const current = r.seats[r.turn];
    const sample = body.action === "sample";
    let text = body.text ?? "", due = body.due ?? null;
    let owner = r.demo || !!r.askedBy || r.tasks.some(t => t.owner === "you");
    if (sample) {
      if (me || !r.demo || !r.turn || (current.joined && !current.sample)) throw stale();
      current.joined = current.sample = true;
      current.lang = "en-IN";
      owner = true;
      due = r.phase === "date" ? addDays(earliest(r), 1) : null;
      const fact = due ? `I can finish on ${due}.` : r.turn === 1 ? "I need the wiring first." : "Where should the switches go?";
      text = isLive() ? await paid(who, "room", 1, async () => (await askJson(z.object({ line: z.string().min(1).max(160) }),
        "Play a fictional worker. Repeat this sentence naturally in English without altering any dates or facts.", fact)).line) : fact;
    } else {
      if (me !== r.turn || !text) throw stale();
      if (me && r.phase === "ask") {
        const u = await paid(who, "room", 1, () => understand({ task: mine.job, lastPromise: null, language: mine.lang,
          today: r.today, turns: [{ who: "contact", text }] }));
        if (u.reply === "opt_out") return stop();
        if (!owner && u.reply === "blocked" && u.p >= .75 && u.stuckWith === "customer" && u.stuckP >= .75) {
          r.askedBy = me;
          owner = true;
          r.seats[0].job = u.question || text;
        }
      }
    }
    if (!advance(r, text, due, owner)) throw new UserError(422, "Choose a day on or after the previous step.");
  }
  await commit(sessionId, changes, [...writes, edit(item, { data: r })], r.tasks);
  return cookie;
}
