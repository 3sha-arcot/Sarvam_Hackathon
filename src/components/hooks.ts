"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { JobView, Workspace } from "@/contracts/extras";
import { useChoice } from "./Locale";
import { api, openBoard, problemIn } from "./api";

/** What works here, and your languages. Null while loading, or on a server without the new features. */
export function useWorkspace(ready = true) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  useEffect(() => {
    if (ready) api<Workspace>("/api/workspace").then(setWorkspace, () => {});
  }, [ready]);
  const choice = useChoice();
  return [workspace && choice ? { ...workspace, uiLang: choice } : workspace, setWorkspace] as const;
}

/** Opens the board first, so a new visitor has one, then reads something from it. */
export function useLoaded<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState("");
  const load = useCallback(() => openBoard().then(() => api<T>(path)).then(
    (got) => { setData(got); setProblem(""); }, (err) => setProblem(problemIn(err))), [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, setData, problem, load };
}

/** True once something has gone on for a few seconds, so the screen can say that it's still working. */
export function useSlow(going: boolean, ms = 4000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!going) return;
    const timer = setTimeout(() => setSlow(true), ms);
    return () => { clearTimeout(timer); setSlow(false); };
  }, [going, ms]);
  return going && slow;
}

/** Runs one thing at a time, and keeps the sentence to show if it fails. */
export function useAttempt() {
  const [busy, setBusy] = useState("");
  const [problem, setProblem] = useState("");
  async function attempt(doing: string, work: () => Promise<unknown>) {
    setBusy(doing);
    setProblem("");
    try { await work(); } catch (err) { setProblem(problemIn(err)); } finally { setBusy(""); }
  }
  return { busy, problem, setProblem, attempt };
}

/** Follows a job until it's over. The server says how long to wait each time. */
export function useJob(onOver: (job: JobView) => void) {
  const [job, setJob] = useState<JobView | null>(null);
  const over = useRef(onOver);
  useEffect(() => { over.current = onOver; });
  useEffect(() => {
    if (!job || job.waitMs === 0) return;
    let gone = false;
    const timer = setTimeout(() => void api<JobView>(`/api/jobs/${job.id}`).then((next) => {
      if (gone) return;
      setJob(next);
      if (next.waitMs === 0) over.current(next);
    }, () => { if (!gone) setJob({ ...job, waitMs: 8000 }); }), job.waitMs); // offline for a moment: ask again
    return () => { gone = true; clearTimeout(timer); };
  }, [job]);
  const follow = (next: JobView) => { setJob(next); if (next.waitMs === 0) over.current(next); };
  const stop = async () => { if (job) setJob(await api<JobView>(`/api/jobs/${job.id}`, undefined, "DELETE")); };
  return { job, follow, stop };
}

