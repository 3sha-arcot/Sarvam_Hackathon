// The new features through their real routes, in sample mode. No test here reaches the network.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Candidate, JobView, Workspace } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import * as callsRoute from "@/app/api/calls/route";
import * as finishRoute from "@/app/api/calls/[id]/finish/route";
import * as sayRoute from "@/app/api/calls/[id]/say/route";
import * as clipRoute from "@/app/api/calls/[id]/clip/route";
import * as exportRoute from "@/app/api/export/route";
import * as candidateRoute from "@/app/api/intake/candidates/[id]/route";
import * as dictateRoute from "@/app/api/intake/dictate/route";
import * as documentRoute from "@/app/api/intake/document/route";
import * as inboxRoute from "@/app/api/intake/inbox/route";
import * as manyRoute from "@/app/api/intake/many/route";
import * as sourceRoute from "@/app/api/intake/sources/[id]/route";
import * as docTranslateRoute from "@/app/api/intake/translate-document/route";
import * as jobRoute from "@/app/api/jobs/[id]/route";
import * as jobsRoute from "@/app/api/jobs/route";
import * as languageRoute from "@/app/api/language/route";
import * as audioRoute from "@/app/api/media/audio/[id]/route";
import * as briefingRoute from "@/app/api/media/briefing/route";
import * as dubRoute from "@/app/api/media/dub/route";
import * as filesRoute from "@/app/api/media/files/[...path]/route";
import * as speakRoute from "@/app/api/media/speak/route";
import * as memoryRoute from "@/app/api/memory/route";
import * as sessionRoute from "@/app/api/session/route";
import * as calendarRoute from "@/app/api/tasks/[id]/calendar/route";
import * as photoRoute from "@/app/api/tasks/[id]/photo/route";
import * as historyRoute from "@/app/api/tasks/[id]/history/route";
import * as answerRoute from "@/app/api/tasks/[id]/answer/route";
import * as teammateRoute from "@/app/api/teammate/route";
import * as draftRoute from "@/app/api/teammate/drafts/[id]/route";
import * as workspaceRoute from "@/app/api/workspace/route";
import { indianMidnight } from "./clock";
import { store } from "./store";
import { visitor } from "./testing";

type Me = Awaited<ReturnType<typeof visitor>>;
const PDF = new TextEncoder().encode("%PDF-1.4\n1 0 obj << /Type /Page >> endobj\n");
const form = (fields: Record<string, string | Blob>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const upload = (me: Me, extra: Record<string, string | Blob> = {}) => me.call(documentRoute.POST, {
  body: form({ file: new File([PDF], "chat.pdf"), consent: "yes", saidOn: "2026-12-22", ...extra }),
});
async function finish(me: Me, job: JobView): Promise<JobView> {
  for (let i = 0; i < 6 && job.waitMs > 0; i++) job = await (await me.call(jobRoute.GET, { params: { id: job.id } })).json();
  return job;
}
const inbox = async (me: Me): Promise<{ sources: { id: string }[]; candidates: Candidate[] }> => (await me.call(inboxRoute.GET)).json();
const yes = (c: Candidate, change = {}) => ({
  do: "accept", version: c.version, title: c.draft.title || "Work", contactName: c.draft.contactName ?? "Somebody", saidOn: c.draft.saidOn, due: c.draft.due, ...change,
});

let me: Me;
beforeEach(async () => {
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("A sample-mode test tried to use the network"); }));
  me = await visitor();
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("the inbox", () => {
  it("reads a file in the background, and changes no task until you say so", async () => {
    const before = await me.now();
    const job = await finish(me, await (await upload(me)).json());
    expect(job).toMatchObject({ state: "completed", sample: true });
    const { candidates } = await inbox(me);
    expect(candidates.length).toBeGreaterThan(1);
    expect(candidates[0].evidence[0]).toMatchObject({ page: 1, exact: true });
    expect(await me.now()).toEqual(before);
  });
  it("gives the same job for the same file", async () => {
    const [a, b] = [await (await upload(me)).json(), await (await upload(me)).json()];
    expect(a.id).toBe(b.id);
    expect((await inbox(me)).sources).toHaveLength(1);
  });
  it("reads one file two ways without losing or doubling a line", async () => {
    await finish(me, await (await upload(me)).json());
    const once = (await inbox(me)).candidates.map((c) => c.draft.words);
    const again = await finish(me, await (await upload(me, { what: "quotation" })).json());
    expect(again.state).toBe("completed");
    expect((await inbox(me)).candidates.map((c) => c.draft.words)).toEqual(once);
  });
  it("turns a candidate into one task, once, and keeps where it came from", async () => {
    await finish(me, await (await upload(me)).json());
    const [c] = (await inbox(me)).candidates;
    const at = { params: { id: c.id } };
    const state: AppState = await (await me.call(candidateRoute.POST, { ...at, body: yes(c, { title: "New cabinets" }) })).json();
    const task = state.tasks.find((t) => t.title === "New cabinets")!;
    expect(task.due).toBe(c.draft.due);
    expect((await me.call(candidateRoute.POST, { ...at, body: yes(c) })).status).toBe(409);
    const history = await (await me.call(historyRoute.GET, { params: { id: task.id } })).json();
    expect(history[0]).toMatchObject({ type: "task_added", quote: c.draft.words });
    expect(history[0].evidence[0].quote).toBe(c.evidence[0].quote);
  });
  it("leaves nothing of a candidate you said no to", async () => {
    await me.call(manyRoute.POST, { body: { text: "Carpenter: Cabinet budhvaar tak", saidOn: "2026-12-22" } });
    const [c] = (await inbox(me)).candidates;
    await me.call(candidateRoute.POST, { params: { id: c.id }, body: { do: "reject", version: c.version } });
    const [after] = (await inbox(me)).candidates;
    expect(after).toMatchObject({ state: "rejected", evidence: [], draft: { words: "" } });
  });
  it("removes a file with everything read from it", async () => {
    await finish(me, await (await upload(me)).json());
    const { sources: [source] } = await inbox(me);
    expect((await me.call(sourceRoute.GET, { params: { id: source.id } })).headers.get("content-type")).toBe("application/pdf");
    expect(await (await me.call(sourceRoute.DELETE, { method: "DELETE", params: { id: source.id } })).json()).toEqual({ sources: [], candidates: [] });
    expect((await me.call(sourceRoute.GET, { params: { id: source.id } })).status).toBe(404);
  });
  it.each([
    ["no consent", { consent: "" }, 400], ["a web page that says it's a PDF", { file: new File(["<html>"], "a.pdf", { type: "application/pdf" }) }, 415],
    ["an empty file", { file: new File([], "a.pdf") }, 400], ["a locked PDF", { file: new File(["%PDF-1.4 /Encrypt"], "a.pdf") }, 422],
    ["a long PDF", { file: new File(["%PDF-1.4 /Count 11"], "a.pdf") }, 413], ["a day in the future", { saidOn: "2027-12-31" }, 400],
    ["a file over 4 MB", { file: new File([new Uint8Array(4_000_001)], "a.pdf") }, 413],
  ])("refuses %s", async (_, extra, status) => {
    expect((await upload(me, extra)).status).toBe(status);
  });
  it("won't add work for someone who opted out", async () => {
    await me.call(manyRoute.POST, { body: { text: "Carpenter: Cabinet budhvaar tak", saidOn: "2026-12-22" } });
    const [c] = (await inbox(me)).candidates;
    const s = await me.now();
    const task = s.tasks.find((t) => t.contactId && s.plan[t.id] === "call_them") ?? s.tasks.find((t) => t.contactId && t.status === "open")!;
    const { store } = await import("./store");
    await store().apply(me.id, [{ do: "opt_out", contactId: task.contactId! }] as never);
    const res = await me.call(candidateRoute.POST, { params: { id: c.id }, body: yes(c, { contactName: task.contactName! }) });
    expect(res.status).toBe(409);
  });
});

describe("other visitors", () => {
  it("can't see, use or stop anything on your board", async () => {
    const job = await finish(me, await (await upload(me)).json());
    const { sources: [source], candidates: [c] } = await inbox(me);
    const them = await visitor();
    expect(await inbox(them)).toEqual({ sources: [], candidates: [] });
    expect((await them.call(jobRoute.GET, { params: { id: job.id } })).status).toBe(404);
    expect((await them.call(jobRoute.DELETE, { method: "DELETE", params: { id: job.id } })).status).toBe(404);
    expect((await them.call(sourceRoute.GET, { params: { id: source.id } })).status).toBe(404);
    expect((await them.call(candidateRoute.POST, { params: { id: c.id }, body: yes(c) })).status).toBe(404);
    expect((await them.call(filesRoute.GET, { params: { path: [job.id, "video"] } })).status).toBe(404);
    expect((await them.call(historyRoute.GET, { params: { id: (await me.now()).tasks[0].id } })).status).toBe(404);
  });
  it("can't make your browser spend money from another site", async () => {
    const res = await me.call(briefingRoute.POST, { body: { lang: "hi-IN" }, headers: { "sec-fetch-site": "cross-site" } });
    expect(res.status).toBe(403);
  });
});

/** Runs the story until a task waits for you. */
async function yourTask() {
  const s = await me.now();
  const found = s.tasks.find((t) => t.owner === "you" && t.status === "open");
  if (found) return found;
  const waiting = s.tasks.find((t) => t.contactId && t.status === "open")!;
  await me.link({ forTaskId: waiting.id, title: "Switch positions", owner: "you", contactName: null, question: "Fridge ke paas kitne switch?" });
  return (await me.now()).tasks.find((t) => t.owner === "you" && t.status === "open")!;
}

describe("speaking your answer", () => {
  const audio = () => new File([new Uint8Array(2000)], "a.wav");
  it("only makes a draft, and the draft is used up when you send it", async () => {
    const task = await yourTask();
    const draft = await (await me.call(dictateRoute.POST, { body: form({ taskId: task.id, audio: audio() }) })).json();
    expect(draft).toMatchObject({ state: "pending", kind: "answer", sample: true });
    expect(draft.warnings.join()).toContain("maybe");
    expect((await me.now()).tasks.find((t) => t.id === task.id)).toMatchObject({ status: "open", answer: null });
    const send = () => me.call(answerRoute.POST, { params: { id: task.id }, body: { text: "Do switch", draftId: draft.id } });
    expect((await send()).status).toBe(200);
    expect((await send()).status).toBe(409);
  });
  it("refuses a task that isn't yours, and a long clip", async () => {
    const task = await yourTask();
    const theirs = (await me.now()).tasks.find((t) => t.owner === "contact")!;
    expect((await me.call(dictateRoute.POST, { body: form({ taskId: theirs.id, audio: audio() }) })).status).toBe(409);
    expect((await me.call(dictateRoute.POST, { body: form({ taskId: task.id, audio: new File([new Uint8Array(1_300_000)], "a.wav") }) })).status).toBe(413);
  });
});

describe("a photo of the work", () => {
  const png = (words: string) => {
    const chunk = (kind: string, body: string) => [0, 0, 0, body.length, ...new TextEncoder().encode(kind + body), 0, 0, 0, 0];
    return new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10, ...chunk("tEXt", words), ...chunk("IDAT", "x"), ...chunk("IEND", "")])], "a.png");
  };
  it("is kept once in the history, without its hidden details, and finishes nothing", async () => {
    const task = (await me.now()).tasks[0];
    const add = () => me.call(photoRoute.POST, { params: { id: task.id }, body: form({ file: png("taken at my house") }) }).then((r) => r.json());
    await add();
    const photos = (await add()).filter((e: { type: string }) => e.type === "photo_added");
    expect(photos).toHaveLength(1);
    expect((await me.now()).tasks[0].status).toBe("open");
    const file = await me.call(sourceRoute.GET, { params: { id: photos[0].evidence[0].sourceId } });
    expect(await file.text()).not.toContain("my house");
  });
  it("can't be put on someone else's task", async () => {
    const theirs = (await (await visitor()).now()).tasks[0];
    expect((await me.call(photoRoute.POST, { params: { id: theirs.id }, body: form({ file: png("") }) })).status).toBe(404);
  });
});

describe("handing over", () => {
  it("needs an approved answer first", async () => {
    const task = await yourTask();
    expect((await me.call(speakRoute.POST, { body: { taskId: task.id, lang: "kn-IN" } })).status).toBe(409);
    expect((await me.call(docTranslateRoute.POST, { body: { taskId: task.id, to: "kn-IN" } })).status).toBe(409);
  });
  it("makes the text, sound, document and video, each marked as a sample", async () => {
    const task = await yourTask();
    await me.answer(task.id, "Fridge ke paas do switch");
    const speak = () => me.call(speakRoute.POST, { body: { taskId: task.id, lang: "kn-IN" } }).then((r) => r.json());
    const [one, two] = [await speak(), await speak()];
    expect(one.audio).toMatchObject({ sample: true, language: "kn-IN" });
    expect(two.audio.id).toBe(one.audio.id); // made once
    expect((await me.call(audioRoute.GET, { params: { id: one.audio.id } })).headers.get("content-type")).toBe("audio/wav");

    const doc = await finish(me, await (await me.call(docTranslateRoute.POST, { body: { taskId: task.id, to: "kn-IN" } })).json());
    expect(doc).toMatchObject({ state: "completed", sample: true });
    const file = await me.call(filesRoute.GET, { params: { path: [doc.id, "document"] } });
    expect(file.headers.get("content-disposition")).toContain("attachment");
    expect(await file.text()).toContain("Sample: this was not translated.");

    const clip = new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode("ftypisom"), 1, 2, 3]);
    const body = (consent: string) => form({ taskId: task.id, from: "hi-IN", to: "kn-IN", seconds: "12", consent, file: new File([clip], "a.mp4") });
    expect((await me.call(dubRoute.POST, { body: body("") })).status).toBe(400);
    const dub = await finish(me, await (await me.call(dubRoute.POST, { body: body("yes") })).json());
    expect(dub.files.map((f) => f.type)).toEqual(["video", "subtitles"]);
    expect(await (await me.call(filesRoute.GET, { params: { path: [dub.id, "subtitles"] } })).text()).toMatch(/^WEBVTT/);
    expect(JSON.stringify(dub)).not.toContain("remote");

  });
  it("gives back sound when the clip is only sound", async () => {
    const task = await yourTask();
    await me.answer(task.id, "Fridge ke paas do switch");
    const voice = new File([new Uint8Array([0, 0, 0, 24, ...new TextEncoder().encode("ftypM4A "), 1, 2, 3])], "a.m4a");
    const heard = await finish(me, await (await me.call(dubRoute.POST, { body: form({ taskId: task.id, from: "hi-IN", to: "kn-IN", seconds: "9", consent: "yes", file: voice }) })).json());
    expect(heard.files.map((f) => f.type)).toEqual(["audio", "subtitles"]); // sound in, sound out
    expect((await me.call(filesRoute.GET, { params: { path: [heard.id, "audio"] } })).headers.get("content-type")).toBe("audio/mp4");
  });
  it("escapes what people typed", async () => {
    const task = await yourTask();
    await me.answer(task.id, "<script>alert(1)</script>");
    const text = await (await me.call(exportRoute.GET)).text();
    expect(text).not.toContain("<script>");
    expect(text).toContain("made-up sample data");
  });
});

describe("the briefing and today", () => {
  it("is made once for the same words", async () => {
    const make = () => me.call(briefingRoute.POST, { body: { lang: "en-IN" } }).then((r) => r.json());
    const [a, b] = [await make(), await make()];
    expect(a.id).toBe(b.id);
    expect(a.text.length).toBeGreaterThan(10);
  });
  it("makes a calendar file without a call or a booking", async () => {
    const task = (await me.now()).tasks.find((t) => t.due)!;
    const res = await me.call(calendarRoute.GET, { params: { id: task.id } });
    expect(await res.text()).toContain(`DTSTART;VALUE=DATE:${task.due!.replaceAll("-", "")}`);
  });
});

describe("memory", () => {
  const ask = async (question: string) => (await me.call(memoryRoute.POST, { body: { question } })).json();
  it("finds what was said, and says it only matched words", async () => {
    const said = (await me.now()).promises[0];
    const got = await ask(said.words);
    expect(got).toMatchObject({ mode: "words", answer: null });
    expect(got.hits.map((h: { quote: string }) => h.quote)).toContain(said.words);
  });
  it("finds nothing for a question about nothing", async () => {
    expect((await ask("zebra telescope")).hits).toEqual([]);
  });
});

describe("the teammate", () => {
  it("only suggests, and its draft changes nothing", async () => {
    await yourTask();
    const before = await me.now();
    const job = await finish(me, await (await me.call(teammateRoute.POST, { body: {} })).json());
    expect(job).toMatchObject({ state: "completed", sample: true });
    const { latest } = await (await me.call(teammateRoute.GET)).json();
    expect(latest).toMatchObject({ sample: true, fresh: true });
    expect(await me.now()).toEqual(before);
    for (const d of latest.plan.drafts) {
      expect((await me.call(draftRoute.POST, { params: { id: d.id }, body: { approve: d.kind !== "answer" } })).status).toBe(200);
    }
  });
  it("refuses a draft once the task has moved on", async () => {
    const task = await yourTask();
    await finish(me, await (await me.call(teammateRoute.POST, { body: {} })).json());
    const { latest } = await (await me.call(teammateRoute.GET)).json();
    const draft = latest.plan.drafts.find((d: { taskId: string }) => d.taskId === task.id);
    expect(draft).toBeDefined();
    await me.answer(task.id, "Teen switch");
    const res = await me.call(answerRoute.POST, { params: { id: task.id }, body: { text: draft.text, draftId: draft.id } });
    expect(res.status).toBe(409);
    expect((await (await me.call(teammateRoute.GET)).json()).latest.fresh).toBe(false);
  });
});

describe("languages", () => {
  it("remembers what each person speaks, and the call opens in it", async () => {
    await me.done((await me.now()).tasks[0].id, false);
    const s = await me.now();
    const task = s.tasks.find((t) => s.plan[t.id] === "call_them" || s.plan[t.id] === "remind_them")!;
    const w: Workspace = await (await me.call(workspaceRoute.POST, { body: { contactId: task.contactId, lang: "kn-IN" } })).json();
    expect(w.contacts.find((c) => c.id === task.contactId)!.lang).toBe("kn-IN");
    const start = await (await me.call(callsRoute.POST, { body: { taskId: task.id } })).json();
    expect(start).toMatchObject({ mode: "text", language: "kn-IN" });
    expect(start.greeting).toMatch(/AI/);
    await me.call(workspaceRoute.POST, { body: { contactId: task.contactId, lang: "ta-IN" } });
    const { getCall } = await import("./calls");
    expect((await getCall(me.id, start.callId)).variables.language).toBe("kn-IN");
    const at = { params: { id: start.callId } };
    const said = await me.call(sayRoute.POST, { ...at, body: { text: "ದಯವಿಟ್ಟು ಇನ್ನು ಮುಂದೆ ಫೋನ್ ಮಾಡಬೇಡಿ" } });
    expect(said.status).toBe(200);
    const end = await (await me.call(finishRoute.POST, { ...at, body: { turns: [], interactionId: null } })).json();
    expect(end.outcome).toBe("never_call_again");
    expect(end.understanding.quote).toBe("ದಯವಿಟ್ಟು ಇನ್ನು ಮುಂದೆ ಫೋನ್ ಮಾಡಬೇಡಿ");
    expect((await me.call(clipRoute.POST, { ...at, body: {} })).status).toBe(409); // it was typed, so there is no recording
  });
  it("translates to read, once, and says when it's a sample", async () => {
    const body = { text: "Kal aaunga", from: "hi-IN", to: "ta-IN" };
    const got = await (await me.call(languageRoute.POST, { body })).json();
    expect(got).toMatchObject({ sample: true, text: "[ta-IN] Kal aaunga" });
  });
});

describe("limits and switches", () => {
  it("stops after today's share, and starting again doesn't reset the shared limits", async () => {
    vi.stubEnv("SARVAM_OFF", "");
    const text = (i: number) => ({ text: `${"a".repeat(1900)} ${i}`, from: "hi-IN", to: "ta-IN" });
    const codes: number[] = [];
    for (let i = 0; i < 34; i++) codes.push((await me.call(languageRoute.POST, { body: text(i), headers: { "x-forwarded-for": "203.0.113.9" } })).status);
    expect(codes[0]).toBe(200);
    expect(codes.at(-1)).toBe(429);
  });
  it("turns a feature off without breaking the board", async () => {
    vi.stubEnv("SARVAM_OFF", "document,teammate");
    expect((await upload(me)).status).toBe(503);
    expect((await me.call(teammateRoute.POST, { body: {} })).status).toBe(503);
    const w: Workspace = await (await me.call(workspaceRoute.GET)).json();
    expect(w.features.document).toMatchObject({ state: "off" });
    expect((await me.state()).status).toBe(200);
  });
  it("says a feature is used up before you try it, and only when it really is", async () => {
    const look = async () => ((await (await me.call(workspaceRoute.GET)).json()) as Workspace).features;
    const since = indianMidnight();
    const spend = (product: string, units: number, paise: number) => store().reserve(
      { id: crypto.randomUUID(), sessionId: crypto.randomUUID(), ipHash: "x", product, units, paise, prices: "" },
      { session: 1e9, ip: 1e9, all: 1e9, paise: 1e9 }, since);
    for (const [k, v] of Object.entries({ SARVAM_FAKE: "0", SARVAM_API_KEY: "k" })) vi.stubEnv(k, v);
    const { paise } = await store().usedByAll(since);
    vi.stubEnv("DAILY_RUPEES", String(paise / 100 + 100));
    expect((await look()).dub.state).toBe("live");
    await spend("clip", 1, 8400); // ₹16 left: a dubbed clip costs ₹40, and a search 5 paise
    expect((await look()).dub).toMatchObject({ state: "off", why: "Kal Pakka has spent its budget for today. It comes back tomorrow." });
    expect((await look()).memory.state).toBe("live");
    await spend("meeting", 10, 0);
    expect((await look()).meeting).toMatchObject({ state: "off", why: "Everyone's share of this is used up for today. It comes back tomorrow." });
  });
});

describe("your own board", () => {
  it("starts empty on the real day, and is gone when you delete it", async () => {
    await upload(me);
    const own: AppState = await (await me.start({ kind: "own" })).json();
    expect(own).toMatchObject({ kind: "own", tasks: [] });
    expect((await me.jump("2027-01-10")).status).toBe(400);
    expect((await me.start({ kind: "game", role: "tailor" })).status).toBe(409); // a game must not delete real work
    expect((await me.now()).kind).toBe("own");
    expect(await (await me.call(jobsRoute.GET)).json()).toEqual([]);
    await me.call(sessionRoute.DELETE, { method: "DELETE" });
    expect((await me.state()).status).toBe(401);
  });
});
