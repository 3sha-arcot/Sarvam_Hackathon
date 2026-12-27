import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as confirm from "@/app/api/calls/[id]/confirm/route";
import * as replyRoute from "@/app/api/reply/[token]/route";
import * as replies from "@/app/api/replies/route";
import * as sessionRoute from "@/app/api/session/route";
import * as stateRoute from "@/app/api/state/route";
import type { AppState } from "@/contracts/types";
import type { Replies, ReplyLink, ReplyPageView } from "@/core/reply-types";
import { setContactLang } from "./preferences";
import { CALL_WORDS } from "@/core/call-words";
import { addTask, linkTask } from "./apply";

beforeEach(() => { vi.stubEnv("REPLY_LINKS", "1"); vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-12-21T10:00:00+05:30")); });
afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

const SITE = "http://localhost";
const promise = (title: string, contactName = "Carpenter") =>
  ({ title, contactName, words: "Kar denge", saidOn: "2026-12-21", due: null, day: { word: null, inDays: null, dayOfMonth: null, tense: "unclear" as const } });

/** An owner with their own board, and a person who only ever gets a link. */
async function owner(...titles: string[]) {
  const started = await sessionRoute.POST(new NextRequest(`${SITE}/api/session`, { method: "POST", body: JSON.stringify({ kind: "own" }) }));
  const cookie = started.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
  const id = cookie.match(/kal_pakka=([^;]+)/)![1];
  for (const title of titles) await addTask(id, promise(title));
  const req = (path: string, body?: unknown) => new NextRequest(`${SITE}/api/${path}`,
    { method: body === undefined ? "GET" : "POST", headers: { cookie }, ...(body !== undefined && { body: JSON.stringify(body) }) });
  const state = async () => (await (await stateRoute.GET(req("state"))).json()) as AppState;
  return {
    id, state,
    list: async () => (await (await replies.GET(req("replies"))).json()) as Replies,
    link: async (title: string, proposed?: string) => {
      const taskId = (await state()).tasks.find((t) => t.title === title)!.id;
      const res = await replies.POST(req("replies", { taskId, proposed }));
      return { status: res.status, ...((await res.json()) as ReplyLink) };
    },
    settle: async (callId: string) => (await replies.POST(req("replies", { settled: callId }))).status,
    confirm: async (callId: string, body: unknown) =>
      confirm.POST(req(`calls/${callId}/confirm`, body), { params: Promise.resolve({ id: callId }) }),
  };
}
const tokenOf = (url: string) => new URL(url).pathname.split("/").pop()!;
const ctx = (token: string) => ({ params: Promise.resolve({ token }) });
const look = async (token: string) => {
  const res = await replyRoute.GET(new NextRequest(`${SITE}/api/reply/${token}`), ctx(token));
  return { status: res.status, ...((await res.json()) as ReplyPageView) };
};
const answerWith = async (token: string, body: unknown) => {
  const res = await replyRoute.POST(new NextRequest(`${SITE}/api/reply/${token}`, { method: "POST", body: JSON.stringify(body) }), ctx(token));
  return res.status;
};

test("a link is that day's one contact, and asking again gives the same link", async () => {
  const me = await owner("Cabinets", "Table");
  const first = await me.link("Cabinets");
  expect(first.status).toBe(200);
  expect(first.message).toContain("Carpenter ji");
  expect(first.url).not.toContain(me.id); // the board's ID opens the board, so it never travels
  expect((await me.link("Cabinets")).url.length).toBe(first.url.length);
  expect((await me.state()).tasks.find((t) => t.title === "Cabinets")!.calls).toBe(1);
  expect((await me.link("Table")).status).toBe(409); // same person, same day
});

test.each(["bn-IN", "kn-IN", "ta-IN"] as const)("a %s link keeps its language and original reply", async language => {
  const me = await owner("Cabinets");
  const contact = (await me.state()).tasks[0].contactId!;
  await setContactLang(me.id, contact, language);
  const link = await me.link("Cabinets");
  const token = tokenOf(link.url);
  await setContactLang(me.id, contact, "en-IN");
  const prompt = CALL_WORDS[language].when.replace("{task}", "Cabinets");
  expect(link.message).toContain(prompt);
  expect(await look(token)).toMatchObject({ language, question: prompt });
  const text = CALL_WORDS[language].day;
  expect(await answerWith(token, { text })).toBe(200);
  expect((await me.list()).waiting[0]).toMatchObject({ language, result: { understanding: { quote: text } } });
  expect((await me.state()).tasks[0].due).toBeNull();
});

test("the person with the link sees the job and nothing else", async () => {
  const me = await owner("Cabinets", "Secret surprise");
  const token = tokenOf((await me.link("Cabinets")).url);
  const page = await look(token);
  expect(page).toMatchObject({ state: "open", task: "Cabinets", sample: false });
  expect(JSON.stringify(page)).not.toContain("Secret");
  expect(JSON.stringify(page)).not.toContain(me.id);
});

test("an answer changes nothing until the owner says what it meant", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  expect(await answerWith(token, { text: "kal ho jayega pakka" })).toBe(200);
  expect((await me.state()).tasks[0].due).toBeNull();
  const { waiting } = await me.list();
  expect(waiting).toHaveLength(1);
  expect(waiting[0].result).toMatchObject({ outcome: "check_with_you", understanding: { quote: "kal ho jayega pakka", day: { inDays: 1 } } });
  const res = await me.confirm(waiting[0].result.callId, { ...waiting[0].result.understanding, reply: "firm" });
  expect(res.status).toBe(200);
  expect((await me.state()).tasks[0].due).toBe("2026-12-22");
  expect((await me.list()).waiting).toEqual([]);
});

test("kal is counted from the day they answered, not the day you look", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  await answerWith(token, { text: "kal ho jayega pakka" });
  vi.setSystemTime(new Date("2026-12-22T10:00:00+05:30"));
  expect((await me.list()).waiting[0].result.understanding.day.inDays).toBe(0);
  vi.setSystemTime(new Date("2026-12-24T10:00:00+05:30"));
  expect((await me.list()).waiting[0].result.understanding.day.inDays).toBeNull(); // it has passed, so nothing is guessed
});

test("a link is answered once, and runs out", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  await answerWith(token, { text: "kal ho jayega pakka" });
  expect(await answerWith(token, { text: "nahi, parso" })).toBe(409);
  expect((await look(token)).state).toBe("sent");

  vi.setSystemTime(new Date("2026-12-22T10:00:00+05:30"));
  const old = tokenOf((await me.link("Cabinets")).url);
  vi.setSystemTime(new Date("2026-12-24T11:00:00+05:30"));
  expect((await look(old)).state).toBe("expired");
  expect(await answerWith(old, { text: "kal" })).toBe(409);
});

test("don't contact me again stops every task of theirs, even after answering", async () => {
  const me = await owner("Cabinets", "Table");
  const token = tokenOf((await me.link("Cabinets")).url);
  await answerWith(token, { text: "kal ho jayega pakka" });
  expect(await answerWith(token, { stop: true })).toBe(200);
  expect((await me.state()).tasks.map((t) => t.status)).toEqual(["stopped", "stopped"]);
  expect((await look(token)).state).toBe("stopped");
});

test("typing that you want no more messages is obeyed at once", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  await answerWith(token, { text: "mujhe dobara phone mat karna" });
  expect((await me.state()).tasks[0].status).toBe("stopped");
  expect((await me.list()).waiting).toEqual([]);
});

test("a made-up or changed link leads nowhere, and nothing is there while it's off", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  expect((await look("made-up")).status).toBe(404);
  expect((await look(token.slice(0, 10) + (token[10] === "A" ? "B" : "A") + token.slice(11))).status).toBe(404);
  vi.stubEnv("REPLY_LINKS", "");
  expect((await look(token)).status).toBe(503);
  expect((await me.list()).enabled).toBe(false);
});

test.each([["2026-12-23", "Wednesday 23 December"], ["2026-12-25", "Friday 25 December"]])("a chosen date %s needs owner confirmation", async (date, said) => {
  const me = await owner("Shelf");
  expect((await me.link("Shelf", "2026-12-20")).status).toBe(400);
  const link = await me.link("Shelf", "2026-12-23");
  expect(link.message).toMatch(/^Namaste Carpenter ji, “Shelf” ke baare mein ek chhota sawaal: kya yeh Wednesday 23 December tak ho sakta hai\? Yahan jawab dein/);
  const token = tokenOf(link.url);
  expect((await look(token)).offer?.day).toBe("2026-12-23");
  expect((await me.link("Shelf", "2026-12-26")).status).toBe(409);
  expect(await answerWith(token, { date: "2027-06-01" })).toBe(400);
  expect(await answerWith(token, { date })).toBe(200);
  expect((await me.state()).tasks[0].due).toBeNull();
  const { result } = (await me.list()).waiting[0];
  expect(result.understanding).toMatchObject({ reply: "firm", quote: said });
  expect((await me.confirm(result.callId, result.understanding)).status).toBe(200);
  expect((await me.state()).tasks[0].due).toBe(date);
});
test("any open link takes a day they pick, and a date that makes no sense is refused", async () => {
  const me = await owner("Shelf");
  const token = tokenOf((await me.link("Shelf")).url);
  expect((await look(token)).today).toBe("2026-12-21");
  expect(await answerWith(token, { date: "2026-12-20" })).toBe(400);
  expect(await answerWith(token, { date: "2026-12-23", needs: "money" })).toBe(400);
  expect(await answerWith(token, { date: "2026-12-23" })).toBe(200);
  expect((await me.state()).tasks[0].due).toBeNull(); // still yours to confirm
  expect((await me.list()).waiting[0]).toMatchObject({ need: null });
  expect(await answerWith(token, { stop: true })).toBe(200);
  expect((await look(token)).state).toBe("stopped");
});

test("what they still need is shown to you, and only you put it on the board", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  expect(await answerWith(token, { date: "2026-12-23", needs: "you", note: "Switch kahan lagane hain?" })).toBe(200);
  const need = { needs: "you", note: "Switch kahan lagane hain?" };
  const { waiting, needs } = await me.list();
  expect(waiting[0].need).toEqual(need);
  expect(needs).toEqual([]); // first you check the day
  await me.confirm(waiting[0].result.callId, waiting[0].result.understanding);
  const after = await me.list();
  expect(after.needs).toMatchObject([{ ...need, task: { title: "Cabinets", due: "2026-12-23" } }]);
  expect((await me.state()).tasks).toHaveLength(1);
  const { tasks } = await linkTask(me.id, { forTaskId: after.needs[0].task.id, title: "Your answer", owner: "you", contactName: null, question: need.note });
  expect(tasks.find((x) => x.title === "Cabinets")).toMatchObject({ due: "2026-12-23", blockedBy: tasks.find((x) => x.owner === "you")!.id });
  expect((await me.list()).needs).toEqual([]);
});

test("a need you've sorted out stays away, and only its owner can settle it", async () => {
  const me = await owner("Cabinets"), other = await owner("Table");
  const token = tokenOf((await me.link("Cabinets")).url);
  await answerWith(token, { date: "2026-12-23", needs: "goods" });
  const { result } = (await me.list()).waiting[0];
  await me.confirm(result.callId, result.understanding);
  expect((await me.list()).needs).toMatchObject([{ needs: "goods", note: null }]);
  expect(await other.settle(result.callId)).toBe(404);
  expect(await me.settle(result.callId)).toBe(200);
  expect((await me.list()).needs).toEqual([]);
});

test("asking to stop is obeyed in the note too", async () => {
  const me = await owner("Cabinets");
  const token = tokenOf((await me.link("Cabinets")).url);
  await answerWith(token, { date: "2026-12-23", needs: "other", note: "mujhe dobara phone mat karna" });
  expect((await me.state()).tasks[0].status).toBe("stopped");
  expect((await me.list())).toMatchObject({ waiting: [], needs: [] });
});

test("the owner learns which work comes next, and the person with the link doesn't", async () => {
  const me = await owner("Cabinets");
  const [cabinets] = (await me.state()).tasks;
  await linkTask(me.id, { forTaskId: cabinets.id, title: "Wiring", owner: "contact", contactName: "Electrician", question: null });
  const link = await me.link("Wiring");
  expect(link.next).toBe("Cabinets");
  expect(link.message).not.toContain("Cabinets");
  expect(JSON.stringify(await look(tokenOf(link.url)))).not.toContain("Cabinets");
});
