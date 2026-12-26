// Runs the hosted teammate. It can read three things about this board and change nothing at all.
import "server-only";
import { z } from "zod";
import type { Proposal, TeammatePlan } from "@/contracts/extras";
import type { Action, Task } from "@/contracts/types";
import { toAppState, type Snapshot } from "@/core/changes";
import { plainDigits } from "@/core/languages";
import { impacts } from "@/core/impact";
import { riskOf } from "@/core/risk";
import { saidBy } from "@/core/said";
import { ProviderError } from "@/understand/provider";
import { lost } from "@/understand/translate";
import { askTeammate, closeTalk, giveResults, openTalk, Plan, readPlan, turnStatus, type ToolCall } from "@/understand/teammate";
import type { Check } from "./job-steps";
import { add, all, taskIs, type Of } from "./items";
import { getSnapshot } from "./state";
import type { Write } from "./store";
import { historyOf } from "./timeline";
import type { Visitor } from "./usage";

const MAX_ROUNDS = 6;
const TITLES: Record<Action, string> = {
  nothing: "none", wait: "wait", wait_for_blocker: "wait_for_blocker", ask_you_for_input: "prepare_owner_answer",
  ask_you_if_done: "ask_owner_if_done", remind_them: "prepare_follow_up", call_them: "prepare_follow_up", hand_back: "owner_decides",
};

/** What the teammate can see: open work, and what our planner allows. No names of people who opted out, and no files. */
export function snapshotFor(s: Snapshot) {
  const state = toAppState(s);
  const quiet = new Set(s.contacts.filter((c) => c.doNotCall).map((c) => c.id));
  return {
    asOf: s.today,
    tasks: s.tasks.filter((t) => t.status === "open").map((t) => ({
      taskRef: t.id, title: t.title, doneBy: t.contactId && quiet.has(t.contactId) ? "someone who opted out" : t.contactName ?? "the owner",
      due: t.due, waitsFor: t.blockedBy, question: t.question, allowedAction: TITLES[state.plan[t.id]],
      risk: riskOf(s.tasks, s.promises, t.id, s.today).reasons.map((r) => r.line),
    })),
  };
}

const Ref = z.object({ taskRef: z.uuid() });

/** The only three functions it can call. The board comes from the visitor's own cookie, never from the arguments. */
export async function runTool(sessionId: string, s: Snapshot, call: Pick<ToolCall, "name" | "arguments">): Promise<{ output: string; isError: boolean }> {
  const reply = (value: unknown) => ({ output: JSON.stringify(value), isError: false });
  const no = (why: string) => ({ output: why, isError: true });
  if (call.name === "read_today_snapshot") return reply(snapshotFor(s));
  const ref = Ref.safeParse(call.arguments);
  const task = ref.success ? s.tasks.find((t) => t.id === ref.data.taskRef) : undefined;
  if (call.name === "read_task_evidence") {
    if (!task) return no("There is no such task.");
    const events = await historyOf(sessionId, s, task.id);
    // A task may be entered days after the promise. Its original quote can also
    // be longer than the saved excerpt, so use the first promise for this task.
    const firstDay = s.promises.filter(p => p.taskId === task.id).map(p => p.saidOn).sort()[0];
    return reply({ taskRef: task.id, evidence: events.filter((e) => e.quote).slice(-8).map((e) =>
      ({ evidenceRef: e.id, saidBy: saidBy(e) === "you" ? "owner" : "worker",
        day: e.type === "task_added" && firstDay && firstDay <= e.storyDay ? firstDay : e.storyDay, quote: e.quote })) });
  }
  if (call.name === "read_blocker_impact") {
    if (!task) return no("There is no such task.");
    const found = impacts(s.tasks, s.today).find((i) => i.rootId === task.id || i.downstream.includes(task.id));
    return reply(found ? { root: found.rootId, downstreamCount: found.downstream.length, reasons: found.why } : { root: task.id, downstreamCount: 0, reasons: [] });
  }
  return no("That isn't something you can do here.");
}

/**
 * Checks every suggestion against the real board. Anything that points at nothing, breaks the planner's rules or
 * cites something that doesn't exist is thrown away. What's left is still only a draft.
 */
export function checkPlan(s: Snapshot, plan: Plan, known: Map<string, { taskId: string; quote: string }>, sample: boolean) {
  const state = toAppState(s);
  const open = new Map(s.tasks.filter((t) => t.status === "open").map((t) => [t.id, t]));
  const cites = (refs: string[], taskId?: string) => refs.filter((r) => known.has(r) && (!taskId || known.get(r)!.taskId === taskId));
  let dropped = 0;
  const keep = <T>(ok: boolean, value: () => T): T[] => { if (ok) return [value()]; dropped++; return []; };
  if (plan.asOf !== s.today) return { plan: { asOf: s.today, actions: [], drafts: [], questions: [], dropped: plan.topActions.length + plan.drafts.length } as TeammatePlan, drafts: [] };

  const actions = plan.topActions.flatMap((a) => {
    const evidence = cites(a.evidenceRefs);
    return keep(open.has(a.taskRef) && a.action === TITLES[state.plan[a.taskRef]] && a.action !== "none" && evidence.length === a.evidenceRefs.length,
      () => ({ taskId: a.taskRef, action: a.action, why: a.reason, evidence }));
  });
  const drafts = plan.drafts.flatMap((d) => {
    const task = open.get(d.taskRef);
    const fits = task && (d.kind === "answer" ? state.plan[task.id] === "ask_you_for_input"
      : d.kind === "follow_up" ? ["call_them", "remind_them"].includes(state.plan[task.id]) : task.answer !== null);
    const quotes = cites(d.evidenceRefs).map((r) => known.get(r)!.quote);
    return keep(Boolean(fits), () => ({ task: task!, draft: {
      kind: d.kind, text: d.text.trim(), why: null, evidence: cites(d.evidenceRefs), sample,
      warnings: madeUp(d.text, [task!.title, task!.question ?? "", task!.answer ?? "", s.today, ...quotes]),
    } }));
  });
  return { plan: { asOf: plan.asOf, actions, drafts: [], questions: plan.questions, dropped } as TeammatePlan, drafts };
}

const numbers = (text: string): string[] => plainDigits(text).match(/\d+/g) ?? [];
/** A number in a draft that is nowhere in what it was given. You should check it. */
const madeUp = (text: string, given: string[]) =>
  (numbers(text).some((n) => !given.some((g) => numbers(g).includes(n))) ? ["This has a number that isn't in your records."] : [])
    .concat(lost(given.join(" "), text).filter((w) => w.includes("says no")).map(() => "The question or quotes say no to something. Check that this does too."));

const ASK = "Prepare my next actions for today. Start with read_today_snapshot.";

export async function startTeammate(who: Visitor, job: Of<"job">): Promise<Record<string, string>> {
  const s = await getSnapshot(who.sessionId);
  if (job.data.sample) return { board: boardIs(s) };
  const talk = await openTalk();
  return { talk, turn: await askTeammate(talk, ASK), board: boardIs(s), rounds: "0" };
}
/** If the board changes while the teammate works, its plan is out of date. */
export const boardIs = (s: Snapshot) => [s.today, ...s.tasks.map((t) => t.id + taskIs(t))].join(";");

export async function checkTeammate(who: Visitor, job: Of<"job">): Promise<Check> {
  const s = await getSnapshot(who.sessionId);
  const { talk, turn, board, rounds } = job.data.remote;
  if (board !== boardIs(s)) {
    if (talk) await closeTalk(talk);
    return { state: "failed", step: null, problem: "Your board changed while this was being prepared. Please ask again." };
  }
  const events = await all(who.sessionId, "event");
  const known = new Map([
    ...s.promises.map((p) => [p.id, { taskId: p.taskId, quote: p.words }] as const),
    ...events.filter((e) => e.data.quote && e.taskId).map((e) => [e.id, { taskId: e.taskId!, quote: e.data.quote! }] as const),
  ]);
  if (job.data.sample) return finish(checkPlan(s, samplePlan(s), known, true), job);

  const now = await turnStatus(talk, turn);
  if (now.status === "in_progress") return { state: "processing", step: "Looking at your board", waitMs: 2500 };
  if (now.status === "requires_action" && now.calls.length) {
    if (Number(rounds) >= MAX_ROUNDS) throw new ProviderError("malformed", "teammate");
    const { requestId } = now.calls[0];
    const mine = now.calls.filter((c) => c.requestId === requestId);
    const results = await Promise.all(mine.map(async (c) => ({ toolCallId: c.toolCallId, ...await runTool(who.sessionId, s, c) })));
    const next = await giveResults(talk, requestId, results);
    return { state: "processing", step: "Looking at your board", remote: { turn: next ?? turn, rounds: String(Number(rounds) + 1) }, waitMs: 2500 };
  }
  if (now.status !== "completed") await closeTalk(talk);
  if (now.status !== "completed") return { state: "failed", step: null, problem: "The teammate stopped early. Your board already shows what to do next." };
  const plan = await readPlan(talk, turn).finally(() => closeTalk(talk)); // even if the plan can't be used
  return finish(checkPlan(s, plan, known, false), job);
}

function finish({ plan, drafts }: ReturnType<typeof checkPlan>, job: Of<"job">): Check {
  const writes: Write[] = drafts.map(({ task, draft }, i) =>
    add("proposal", { ...draft, taskIs: taskIs(task) }, { key: `${job.id}:${i}`, taskId: task.id, state: "pending" }, true));
  return { state: "completed", step: null, writes, remote: { plan: JSON.stringify(plan) } };
}

/** Sample mode shows our own planner's order in the same shape. It's labelled, and no agent took part. */
function samplePlan(s: Snapshot): Plan {
  const [first] = impacts(s.tasks, s.today);
  const task: Task | undefined = s.tasks.find((t) => t.id === first?.rootId) ?? s.tasks.find((t) => t.status === "open");
  const action = task && TITLES[toAppState(s).plan[task.id]];
  return {
    asOf: s.today, questions: [], limitations: ["Sample"],
    topActions: task && action ? [{ taskRef: task.id, action, reason: first?.why.join(". ") || "It's the only open task", evidenceRefs: [] }] : [],
    drafts: task && action === "prepare_owner_answer"
      ? [{ taskRef: task.id, kind: "answer", text: "Fridge ke paas do switch lagaiye.", evidenceRefs: [] }] : [],
  };
}

export async function latestPlan(sessionId: string): Promise<{ jobId: string; plan: TeammatePlan; sample: boolean; fresh: boolean } | null> {
  const job = (await all(sessionId, "job")).findLast((j) => j.data.kind === "teammate" && j.state === "completed");
  if (!job?.data.remote.plan) return null;
  const plan = JSON.parse(job.data.remote.plan) as TeammatePlan;
  const drafts = (await all(sessionId, "proposal")).filter((p) => p.key?.startsWith(job.id) && p.state === "pending").map(showProposal);
  const fresh = job.data.remote.board === boardIs(await getSnapshot(sessionId));
  return { jobId: job.id, plan: { ...plan, drafts }, sample: job.data.sample, fresh };
}
export const showProposal = (p: Of<"proposal">): Proposal => {
  const { taskIs: _, ...data } = p.data;
  return { ...data, id: p.id, taskId: p.taskId!, state: p.state as Proposal["state"] };
};
