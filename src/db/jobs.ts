import "server-only";
import type { JobKind, JobState, JobView, Lang } from "@/contracts/extras";
import { ProviderError } from "@/understand/provider";
import { isLive } from "@/voice/sarvam";
import { STEPS, type Check } from "./job-steps";
import { add, all, byKey, commit, edit, hash, one, type JobData, type Of } from "./items";
import { explain, isOff, paid, type Visitor } from "./usage";
import { UserError } from "./errors";
import type { Write } from "./store";

type Job = Of<"job">;
const OVER: JobState[] = ["partial", "completed", "failed", "canceled", "expired"];
const isOver = (job: Job) => OVER.includes(job.state as JobState);

const GIVE_UP_MS = 25 * 60_000;
const MAX_TRIES = 8;
/** Longer than any single step. If a server dies in the middle, the next request takes over after this. */
const LEASE_MS = 90_000;
const later = (ms: number) => new Date(Date.now() + ms).toISOString();

export interface NewJob {
  kind: JobKind; sourceId?: string; taskId?: string; language?: Lang; saidOn?: string | null;
  /** Small choices the step needs, such as handwritten or printed. Part of what makes two jobs the same. */
  options?: Record<string, string>;
}

/** Starts something that takes a while. Asking for the same thing again returns the job you already have. */
export async function startJob(who: Visitor, input: NewJob): Promise<JobView> {
  if (isOff(input.kind)) throw new UserError(503, "This is switched off right now.");
  const name = await hash(input.kind, input.sourceId ?? "", input.taskId ?? "", input.language ?? "",
    JSON.stringify(input.options ?? {}));
  const before = (await all(who.sessionId, "job")).filter((j) => j.key?.startsWith(name));
  const same = before.findLast((j) => !["failed", "canceled", "expired"].includes(j.state));
  if (same) return view(await advance(who, same.id));
  const key = `${name}#${before.length}`;
  const data: JobData = {
    kind: input.kind, sourceId: input.sourceId ?? null, language: input.language ?? null, sample: !isLive(),
    remote: input.options ?? {},
    step: null, problem: null, tries: 0, nextAt: later(0), deadline: later(GIVE_UP_MS), saidOn: input.saidOn ?? null, usage: null,
  };
  const { item } = add("job", data, { key, state: "queued", taskId: input.taskId ?? null });
  // Saved before anything is sent, so a job can be found again whatever happens next.
  await commit(who.sessionId, [], [{ do: "add", item, ifNew: true }]);
  const mine = await byKey(who.sessionId, "job", key);
  return view(await advance(who, mine!.id));
}

/** Takes a job one step further, if it's time. Two requests at once can't both do the same step. */
export async function advance(who: Visitor, id: string): Promise<Job> {
  let job = await one(who.sessionId, "job", id);
  if (isOver(job) || job.data.nextAt > new Date().toISOString()) return job;
  const save = async (state: JobState, change: Partial<JobData>, writes: Write[] = []) => {
    await commit(who.sessionId, [], [edit(job, { state, data: { ...job.data, ...change } }), ...writes]);
    job = await one(who.sessionId, "job", id);
  };
  try {
    if (job.data.deadline < new Date().toISOString()) {
      await save("expired", { step: null, problem: "This took too long, so we stopped waiting. You can try again." });
      return job;
    }
    await save(job.state as JobState, { nextAt: later(LEASE_MS) }); // this step is ours now
  } catch (err) {
    if (err instanceof UserError && err.status === 409) return one(who.sessionId, "job", id); // someone else has it
    throw err;
  }

  const steps = STEPS[job.data.kind];
  let next: Check;
  try {
    if (job.state === "queued") {
      const remote = await paid(who, job.data.kind, steps.units?.(job) ?? 1, () => steps.submit(who, job));
      next = { state: "submitted", remote };
    } else {
      next = await steps.check(who, job);
    }
  } catch (err) {
    next = afterError(err, job, steps.canRepeat, steps.instead);
  }
  const { state, writes = [], waitMs = 3000, remote, ...rest } = next;
  await save(state, {
    ...rest, remote: { ...job.data.remote, ...remote }, nextAt: later(job.data.sample ? 0 : waitMs),
    tries: next.tries ?? 0,
  }, writes).catch(async (err) => {
    if (!(err instanceof UserError && err.status === 409)) throw err;
    job = await one(who.sessionId, "job", id); // it was canceled meanwhile, so the result is dropped
  });
  return job;
}

function afterError(err: unknown, job: Job, canRepeat: boolean, instead: string): Check {
  const passing = err instanceof ProviderError && ["busy", "timeout", "down"].includes(err.code);
  const starting = job.state === "queued";
  if (passing && job.data.tries < MAX_TRIES && (!starting || canRepeat || err.code === "busy")) {
    return { state: job.state as JobState, tries: job.data.tries + 1, waitMs: Math.min(30_000, 3000 * 2 ** job.data.tries) };
  }
  // Without this, trying again could pay for the same work twice.
  if (starting && passing) return { state: "failed", problem: `Sarvam didn't answer, so we can't tell whether it started. ${instead}` };
  return { state: "failed", problem: explain(err, instead).message };
}

/** Stops waiting. We can't promise that Sarvam stops too, or that it costs nothing. */
export async function cancelJob(who: Visitor, id: string): Promise<JobView> {
  const job = await one(who.sessionId, "job", id);
  if (isOver(job)) return view(job);
  await commit(who.sessionId, [], [edit(job, { state: "canceled", data: { ...job.data, step: null, problem: "You stopped this. Sarvam may still finish it on their side." } })]);
  await STEPS[job.data.kind].cancel?.(job).catch(() => {});
  return view(await one(who.sessionId, "job", id));
}

export const jobsOf = async (sessionId: string): Promise<JobView[]> => (await all(sessionId, "job")).map(view);

/** What the browser may see. Sarvam's own IDs stay here. */
export function view(job: Job): JobView {
  const { kind, sourceId, language, step, problem, sample, nextAt } = job.data;
  return {
    id: job.id, kind, state: job.state as JobState, taskId: job.taskId, sourceId, language, step, problem, sample,
    waitMs: isOver(job) ? 0 : Math.min(15_000, Math.max(1500, Date.parse(nextAt) - Date.now())),
    files: ["completed", "partial"].includes(job.state)
      ? STEPS[kind].files(job).map((type) => ({ type, url: `/api/media/files/${job.id}/${type}` })) : [],
    createdAt: job.createdAt,
  };
}
