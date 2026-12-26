// Background jobs when things go wrong: two requests at once, a lost answer, a late result, a changed board.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toAppState } from "@/core/changes";
import type { Plan } from "@/understand/teammate";
import { addFile } from "./inbox";
import { note } from "./timeline";
import { all, commit, one } from "./items";
import { advance, cancelJob, startJob, view } from "./jobs";
import { getSnapshot } from "./state";
import { boardIs, checkPlan, runTool, snapshotFor } from "./teammate";
import { onDay, visitor } from "./testing";
import { store } from "./store";

const net = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const PDF = () => new File(["%PDF-1.4 /Type /Page >"], "a.pdf");
let who: { sessionId: string; ip: string };
let me: Awaited<ReturnType<typeof visitor>>;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-26T06:00:00Z") });
  net.mockReset();
  vi.stubGlobal("fetch", net);
  for (const [k, v] of Object.entries({ SARVAM_FAKE: "0", SARVAM_API_KEY: "k", SARVAM_AGENT_KEY: "a", SARVAM_TEAMMATE_ID: "t", DAILY_RUPEES: "100000" })) vi.stubEnv(k, v);
  vi.spyOn(console, "warn").mockImplementation(() => {});
  me = await visitor();
  who = { sessionId: me.id, ip: `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` };
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);
async function documentJob() {
  const source = await addFile(who.sessionId, PDF(), /pdf/, "2026-12-22");
  return startJob(who, { kind: "document", sourceId: source.id, saidOn: "2026-12-22" });
}
const usage = async () => store().used(who.sessionId, "2026-12-25T00:00:00Z");

describe("a job", () => {
  it("is sent once when two requests arrive together", async () => {
    net.mockImplementation(async () => json({ job_id: "j" }));
    const [a, b] = await Promise.all([documentJob(), documentJob()]);
    expect(a.id).toBe(b.id);
    expect(net).toHaveBeenCalledTimes(1);
    expect((await usage()).document).toBe(1);
  });
  it("is checked by one of two tabs", async () => {
    net.mockImplementation(async () => json({ job_id: "j" }));
    const job = await documentJob();
    wait(5000);
    net.mockReset().mockImplementation(async () => json({ status: "running" }));
    await Promise.all([advance(who, job.id), advance(who, job.id), advance(who, job.id)]);
    expect(net).toHaveBeenCalledTimes(1);
  });
  it("isn't asked about before it's time", async () => {
    net.mockImplementation(async () => json({ job_id: "j" }));
    const job = await documentJob();
    await advance(who, job.id);
    expect(net).toHaveBeenCalledTimes(1);
  });
  it("carries on by itself after Sarvam was down for a moment", async () => {
    net.mockImplementation(async () => json({ job_id: "j" }));
    const job = await documentJob();
    wait(5000);
    net.mockReset().mockRejectedValue(new TypeError("down"));
    expect((await advance(who, job.id)).state).toBe("submitted");
    wait(60_000);
    net.mockReset().mockImplementation(async () => json({ status: "failed", error: { code: "x" } }));
    expect((await advance(who, job.id))).toMatchObject({ state: "failed" });
  });
  it("gives up in the end", async () => {
    net.mockImplementation(async () => json({ job_id: "j" }));
    const job = await documentJob();
    wait(26 * 60_000);
    expect(view(await advance(who, job.id))).toMatchObject({ state: "expired", waitMs: 0 });
  });
  it("drops a result that arrives after you stopped it", async () => {
    net.mockImplementation(async () => json({ job_id: "j" }));
    const job = await documentJob();
    wait(5000);
    net.mockReset().mockImplementation(async (url) => {
      if (url.endsWith("/status")) await cancelJob(who, job.id);
      return json({ status: "failed" });
    });
    expect((await advance(who, job.id)).state).toBe("canceled");
    expect(await all(who.sessionId, "candidate")).toEqual([]);
  });
  it("isn't sent again when we can't tell whether a dub started, and stays counted", async () => {
    net.mockRejectedValue(new TypeError("lost"));
    const clip = new File([new Uint8Array([0, 0, 0, 24]), "ftypisom....."], "a.mp4");
    const source = await addFile(who.sessionId, clip, /mp4/, null);
    const start = () => startJob(who, { kind: "dub", sourceId: source.id, language: "kn-IN", options: { from: "hi-IN" } });
    expect(await start()).toMatchObject({ state: "failed", problem: expect.stringContaining("can't tell") });
    expect(net).toHaveBeenCalledTimes(1);
    expect((await usage()).dub).toBe(1);
    expect(await start()).toMatchObject({ state: "failed", problem: expect.stringContaining("share of this") });
    expect(net).toHaveBeenCalledTimes(1);
  });
  it("gives the money back when Sarvam refuses the file", async () => {
    net.mockImplementation(async () => json({}, 422));
    expect(await documentJob()).toMatchObject({ state: "failed" });
    expect((await usage()).document ?? 0).toBe(0);
  });
  it("tells the browser nothing about Sarvam's own IDs", async () => {
    net.mockImplementation(async () => json({ job_id: "sarvam-job-77" }));
    expect(JSON.stringify(await documentJob())).not.toContain("sarvam-job-77");
  });
});

describe("the teammate", () => {
  const empty: Plan = { asOf: "2026-12-28", topActions: [], drafts: [], questions: [], limitations: [] };
  const known = new Map<string, { taskId: string; quote: string }>();

  it("throws away anything the planner wouldn't allow", async () => {
    const s = await getSnapshot(who.sessionId);
    const [task] = s.tasks; // the carpenter has until Wednesday, so nobody may be called
    expect(toAppState(s).plan[task.id]).toBe("wait");
    const { plan, drafts } = checkPlan(s, {
      ...empty,
      topActions: [
        { taskRef: task.id, action: "prepare_follow_up", reason: "Call now", evidenceRefs: [] },
        { taskRef: crypto.randomUUID(), action: "wait", reason: "No such task", evidenceRefs: [] },
        { taskRef: task.id, action: "wait", reason: "Made-up proof", evidenceRefs: ["nope"] },
        { taskRef: task.id, action: "wait", reason: "It isn't due yet", evidenceRefs: [] },
      ],
      drafts: [{ taskRef: task.id, kind: "follow_up", text: "Call me", evidenceRefs: [] }],
    }, known, false);
    expect(plan.actions.map((a) => a.why)).toEqual(["It isn't due yet"]);
    expect(drafts).toEqual([]);
    expect(plan.dropped).toBe(4);
  });
  it("throws away a whole plan for another day", async () => {
    const s = await getSnapshot(who.sessionId);
    const got = checkPlan(s, { ...empty, asOf: "2026-12-20", topActions: [{ taskRef: s.tasks[0].id, action: "wait", reason: "x", evidenceRefs: [] }] }, known, false);
    expect(got.plan).toMatchObject({ actions: [], dropped: 1 });
  });
  it("dates an older kal promise from when it was said, even if the same words recur", async () => {
    const words = "Kal pakka";
    const saidOn = "2026-12-23";
    const due = "2026-12-24";
    expect((await me.add({ title: "Shelf", contactName: "Carpenter", words, saidOn, due, day: onDay("kal") })).ok).toBe(true);
    const s = await getSnapshot(me.id);
    const taskRef = (await me.task("Shelf")).id;
    expect(s.today > due).toBe(true);
    expect(snapshotFor(s).tasks.find(t => t.taskRef === taskRef)?.due).toBe(due);
    const first = s.promises.find(p => p.taskId === taskRef)!;
    const later = { ...first, id: crypto.randomUUID(), saidOn: s.today };
    await commit(me.id, [], [note(s, taskRef, { type: "promise_made", actor: "them", quote: words })]);
    const result = await runTool(me.id, { ...s, promises: [later, ...s.promises] },
      { name: "read_task_evidence", arguments: { taskRef } });
    expect(JSON.parse(result.output).evidence).toEqual([
      expect.objectContaining({ quote: words, day: saidOn }),
      expect.objectContaining({ quote: words, day: s.today }),
    ]);
  });
  it("can only read, and only this board", async () => {
    const s = await getSnapshot(who.sessionId);
    const theirs = (await (await visitor()).now()).tasks[0].id;
    const run = (name: string, args: unknown) => runTool(who.sessionId, s, { name, arguments: args });
    expect(await run("delete_task", { taskRef: s.tasks[0].id })).toMatchObject({ isError: true });
    expect(await run("read_task_evidence", { taskRef: theirs })).toMatchObject({ isError: true });
    expect(await run("read_task_evidence", { taskRef: s.tasks[0].id, sessionId: "other" })).toMatchObject({ isError: false });
    expect((await run("read_today_snapshot", {})).output).toContain("Kitchen cabinets");
  });
  it("doesn't learn the name of someone who opted out", async () => {
    const s = await getSnapshot(who.sessionId);
    s.contacts[0].doNotCall = true;
    expect(JSON.stringify(snapshotFor(s))).not.toContain("Carpenter");
  });
  it("stops if the board changes while it works", async () => {
    net.mockImplementation(async (url) => json(url.endsWith("/responses") ? { responseId: "r" } : { id: "c" }));
    const s = await getSnapshot(who.sessionId);
    const job = await startJob(who, { kind: "teammate", options: { about: boardIs(s) } });
    await me.done(s.tasks[0].id, false);
    wait(5000);
    expect(await advance(who, job.id)).toMatchObject({ state: "failed" });
    expect((await one(who.sessionId, "job", job.id)).data.problem).toContain("board changed");
  });
});
