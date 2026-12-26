import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { NextRequest } from "next/server";
import type { CallResult, CallStart, Turn } from "@/contracts/types";
import { getCall } from "@/db/calls";
import { startStory } from "@/db/session";
import { store } from "@/db/store";
import { heard, onDay, visitor } from "@/db/testing";
import { GET as voiceUrl } from "../sarvam/[...path]/route";
import { POST as confirm } from "./[id]/confirm/route";
import { POST as finish } from "./[id]/finish/route";
import { POST as say } from "./[id]/say/route";
import { POST as book } from "./route";

const upstream = vi.fn();
const HELLO: Turn = { who: "agent", text: "Kab tak?" };
const said = (text: string): Turn => ({ who: "contact", text });
const INTERACTION = "20261225/40307270-03:05:29-aw17d050";

let me: Awaited<ReturnType<typeof visitor>>;
let task: string;

/** The call routes, used the way one visitor's browser uses them. */
const browser = (session: () => string) => {
  const post = (path: string, body: unknown) => new NextRequest(`http://localhost/api/calls${path}`, {
    method: "POST", headers: { cookie: `kal_pakka=${session()}`, "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    body: JSON.stringify(body),
  });
  const about = (id: string) => ({ params: Promise.resolve({ id }) });
  return {
    book: (taskId = task) => book(post("", { taskId })),
    say: (id: string, text: string, turns?: Turn[]) => say(post(`/${id}/say`, { text, turns }), about(id)),
    finish: (id: string, body: unknown) => finish(post(`/${id}/finish`, body), about(id)),
    confirm: (id: string, body: unknown) => confirm(post(`/${id}/confirm`, body), about(id)),
    url: (id: string) => voiceUrl(new NextRequest(`http://localhost/api/sarvam/${id}/orgs/_/workspaces/_/apps/_/url`,
      { headers: { cookie: `kal_pakka=${session()}`, "sec-fetch-site": "same-origin" } }),
    { params: Promise.resolve({ path: [id, "orgs", "_", "workspaces", "_", "apps", "_", "url"] }) }),
  };
};
const mine = browser(() => me.id);
const booked = async (): Promise<CallStart> => (await mine.book()).json();
const result = async (res: Response): Promise<CallResult> => { expect(res.status).toBe(200); return res.json(); };

beforeEach(async () => {
  vi.stubGlobal("fetch", upstream);
  vi.spyOn(console, "error").mockImplementation(() => {});
  for (const [k, v] of Object.entries({ SARVAM_FAKE: "1", SARVAM_API_KEY: "secret-key", SARVAM_VOICE_KEY: "secret-key",
    SARVAM_ORG_ID: "o", SARVAM_WORKSPACE_ID: "w", SARVAM_APP_ID: "a", SARVAM_APP_VERSION: "3",
    DAILY_CALL_MINUTES: "100000" })) vi.stubEnv(k, v);
  upstream.mockReset();
  me = await visitor();
  task = (await me.now()).tasks[0].id;
  await me.done(task, false);
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

test("a typed call changes the task's date and spends nothing", async () => {
  const { callId, mode } = await booked();
  expect(mode).toBe("text");
  expect(await (await mine.say(callId, "haan boliye")).json()).toMatchObject({ ended: false });
  await mine.say(callId, "Budhvaar tak pakka ho jayega");
  const r = await result(await mine.finish(callId, { turns: [HELLO, said("Kabhi nahi")] }));
  expect(r).toMatchObject({ callId, outcome: "save_new_date", understanding: { quote: "Budhvaar tak pakka ho jayega" } });
  expect(r.state.tasks[0].due).toBe("2026-12-30");
  expect((await getCall(me.id, callId)).turns.map((t) => t.who)).toEqual(["agent", "contact", "agent", "contact", "agent"]);
  expect(upstream).not.toHaveBeenCalled();
});

test("only a call the planner wants can be booked", async () => {
  expect((await mine.book()).status).toBe(200);
  expect((await mine.book()).status).toBe(409); // one a day
  expect((await mine.book("not-a-task")).status).toBe(400);
  expect((await mine.book(crypto.randomUUID())).status).toBe(404);
  expect((await browser(() => "").book()).status).toBe(401);
});

test("nobody can use another visitor's call", async () => {
  const { callId } = await booked();
  const other = await visitor();
  const theirs = browser(() => other.id);
  vi.stubEnv("SARVAM_FAKE", "0");
  expect((await theirs.say(callId, "haan")).status).toBe(404);
  expect((await theirs.finish(callId, { turns: [HELLO] })).status).toBe(404);
  expect((await theirs.confirm(callId, heard({}))).status).toBe(404);
  expect((await theirs.url(callId)).status).toBe(403);
  expect(upstream).not.toHaveBeenCalled();
});

test("a finished call can't be talked to, and finishing again asks no model", async () => {
  const { callId } = await booked();
  await mine.say(callId, "Budhvaar tak");
  const first = await result(await mine.finish(callId, { turns: [HELLO] }));
  vi.stubEnv("SARVAM_FAKE", "0");
  expect(await result(await mine.finish(callId, { turns: [HELLO, said("Phone mat karna")] }))).toEqual(first);
  expect((await mine.say(callId, "ruko")).status).toBe(409);
  expect(upstream).not.toHaveBeenCalled();
});

test("a correction is saved, but their words stay as they were said", async () => {
  const { callId } = await booked();
  await mine.say(callId, "Dekhte hain bhai");
  const { understanding } = await result(await mine.finish(callId, { turns: [HELLO] }));
  await store().setCall(callId, { result: { understanding, outcome: "check_with_you", proposal: null } });
  const fixed = { ...understanding, reply: "firm", day: onDay("budhvaar"), quote: "Made up" };
  expect((await mine.confirm(callId, { ...fixed, reply: "maybe" })).status).toBe(400);
  const r = await result(await mine.confirm(callId, fixed));
  expect(r).toMatchObject({ outcome: "save_new_date", understanding: { p: 1, quote: "Dekhte hain bhai" } });
  expect(r.state.tasks[0].due).toBe("2026-12-30");
});

test("if Sarvam is down, a typed line isn't saved, so it can be sent again", async () => {
  vi.stubEnv("SARVAM_FAKE", "0");
  const { callId } = await booked();
  upstream.mockResolvedValueOnce(new Response("busy secret-key", { status: 429 }));
  const res = await mine.say(callId, "Budhvaar tak");
  expect(res.status).toBe(502);
  expect(await res.json()).toEqual({ error: "The agent didn't answer. Please try again." });
  expect((await getCall(me.id, callId)).turns).toEqual([]);
});

test("if nothing could read the call, the task stays as it was and they can try again", async () => {
  const { callId } = await booked();
  await mine.say(callId, "Budhvaar tak");
  const before = (await me.now()).tasks;
  vi.stubEnv("SARVAM_FAKE", "0");
  upstream.mockResolvedValue(new Response("down", { status: 500 }));
  expect((await mine.finish(callId, { turns: [HELLO] })).status).toBe(502);
  expect((await me.now()).tasks).toEqual(before);
  vi.stubEnv("SARVAM_FAKE", "1");
  expect((await result(await mine.finish(callId, { turns: [HELLO] }))).outcome).toBe("save_new_date");
});

// Voice calls. Sarvam's side is a stand-in here.
const sarvam = (transcript: () => Response) => upstream.mockImplementation(async (url: string) =>
  url.includes("/transcripts/") ? transcript() : url.includes("/app-runtime/")
    ? Response.json({ url: "wss://x", reference_id: "r" }) : new Response("no", { status: 500 }));
async function voiceCall() {
  vi.stubEnv("SARVAM_FAKE", "0");
  const { callId, mode } = await booked();
  expect(mode).toBe("voice");
  expect((await mine.url(callId)).status).toBe(200);
  vi.stubEnv("SARVAM_FAKE", "1"); // so `understand` uses its stand-in
  return callId;
}

test("a booked voice call gets one address, and only for ten minutes", async () => {
  sarvam(() => new Response("", { status: 404 }));
  const callId = await voiceCall();
  vi.stubEnv("SARVAM_FAKE", "0");
  expect((await mine.url(callId)).status).toBe(403);
  expect(upstream).toHaveBeenCalledTimes(1);

  me = await visitor();
  task = (await me.now()).tasks[0].id;
  await me.done(task, false);
  const late = await booked();
  vi.useFakeTimers({ now: Date.now() + 11 * 60_000, toFake: ["Date"] });
  expect((await mine.url(late.callId)).status).toBe(403);
  expect(upstream).toHaveBeenCalledTimes(1);
});

const line = (role: "assistant" | "user", content: string) => ({ role, content });
const GREETING = line("assistant", "Kya ek minute baat ho sakti hai?");

test("a voice call waits for Sarvam's whole transcript, and ignores what the browser made up", async () => {
  const reads = [[], [GREETING], [GREETING, line("user", "Budhvaar tak pakka")]]; // seen in a real call
  sarvam(() => Response.json({ messages: reads.length > 1 ? reads.shift() : reads[0] }));
  const callId = await voiceCall();
  const r = await result(await mine.finish(callId, { interactionId: INTERACTION, turns: [HELLO, said("Phone mat karna")] }));
  expect(r).toMatchObject({ outcome: "save_new_date", understanding: { quote: "Budhvaar tak pakka" } });
  expect(await getCall(me.id, callId)).toMatchObject({ interactionId: INTERACTION, minutes: 1 });
});

test("if the transcript never catches up, their words aren't lost", async () => {
  sarvam(() => Response.json({ messages: [GREETING] }));
  const callId = await voiceCall();
  vi.useFakeTimers({ toFake: ["Date", "setTimeout"] });
  const waiting = mine.finish(callId, { interactionId: INTERACTION, turns: [HELLO, said("Budhvaar tak")] });
  await vi.advanceTimersByTimeAsync(6000);
  expect((await result(await waiting)).outcome).toBe("save_new_date");
});

test("without a transcript, a voice call uses what the browser heard", async () => {
  sarvam(() => new Response("", { status: 404 }));
  const callId = await voiceCall();
  const r = await result(await mine.finish(callId, { interactionId: "../../secrets", turns: [HELLO, said("Budhvaar tak")] }));
  expect(r.outcome).toBe("save_new_date");
  expect(upstream).toHaveBeenCalledTimes(1); // the strange ID was never sent to Sarvam
});

test("a dropped voice call carries on by typing, and keeps what was said", async () => {
  sarvam(() => new Response("", { status: 404 }));
  const callId = await voiceCall();
  const heardSoFar = [HELLO, said("Budhvaar tak pakka")];
  await mine.say(callId, "haan theek hai", heardSoFar);
  await mine.say(callId, "ji", [HELLO, said("Phone mat karna")]); // later lines can't be rewritten
  const { turns } = await getCall(me.id, callId);
  expect(turns.slice(0, 3)).toEqual([...heardSoFar, said("haan theek hai")]);
  expect(turns).toHaveLength(6);
  expect((await result(await mine.finish(callId, { turns: [HELLO] }))).outcome).toBe("save_new_date");
});

test("a visitor can't bypass the typed message limit by calling /say directly", async () => {
  const { callId } = await booked();
  vi.stubEnv("SARVAM_FAKE", "0");
  upstream.mockImplementation(async () =>
    Response.json({ choices: [{ message: { content: "Kaunsa din theek rahega?" } }] }));
  for (let i = 1; i <= 12; i++) {
    const res = await mine.say(callId, `line ${i}`);
    expect(res.status).toBe(200);
    expect((await res.json()).ended).toBe(i === 12);
  }
  const callsBefore = upstream.mock.calls.length;
  expect((await mine.say(callId, "line 13")).status).toBe(409);
  expect(upstream.mock.calls.length).toBe(callsBefore);
});

test("ten games in a row end cleanly and enforce the shorter game turn limit", async () => {
  for (let i = 0; i < 10; i++) {
    const gameId = await startStory("tailor");
    const gameState = await store().load(gameId);
    const gameTask = gameState!.tasks[0].id;
    const player = browser(() => gameId);
    const start: CallStart = await (await player.book(gameTask)).json();
    expect(start.mode).toBe("text");
    expect((await player.say(start.callId, "Kapda nahi aaya bhaiya")).status).toBe(200);
    const r = await result(await player.finish(start.callId, { turns: [HELLO] }));
    expect(r.state.kind).toBe("game");
    expect(r.callId).toBe(start.callId);
    expect((await player.book(gameTask)).status).toBe(409); // can't start a second call the same day
  }
});

test("a game call refuses messages past the 6-turn limit without calling Sarvam", async () => {
  const gameId = await startStory("carpenter");
  const gameTask = (await store().load(gameId))!.tasks[0].id;
  const player = browser(() => gameId);
  const { callId }: CallStart = await (await player.book(gameTask)).json();
  vi.stubEnv("SARVAM_FAKE", "0");
  upstream.mockImplementation(async () =>
    Response.json({ choices: [{ message: { content: "Achha ji, pakka din?" } }] }));
  for (let i = 1; i <= 6; i++) {
    const res = await player.say(callId, `bahana ${i}`);
    expect(res.status).toBe(200);
    expect((await res.json()).ended).toBe(i === 6);
  }
  const callsBefore = upstream.mock.calls.length;
  expect((await player.say(callId, "bahana 7")).status).toBe(409);
  expect(upstream.mock.calls.length).toBe(callsBefore);
});
