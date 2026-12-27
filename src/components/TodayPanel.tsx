"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Artifact, JobView, Proposal, TeammatePlan, Workspace } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { briefFacts, briefText } from "@/core/brief";
import { impacts } from "@/core/impact";
import { api } from "./api";
import { useAttempt, useJob } from "./hooks";
import { Icon } from "./icons";
import { JobLine } from "./JobLine";
import { Player } from "./Player";
import { htmlLanguage, MESSAGES } from "./messages";
import { capability, normalizeLocale } from "@/core/languages";
import { T, useWords } from "./Locale";
import { yearEnd } from "@/core/new-year";
import { forgetTried, HELP, itHelped, triedFor } from "./stuck-store";

/** The one thing worth doing first, and why. It only points at the button. The board has the button. */
export function TopBlocker({ state }: { state: AppState }) {
  const [top] = impacts(state.tasks, state.today);
  const root = state.tasks.find((t) => t.id === top?.rootId);
  if (!top || !root || top.downstream.length === 0) return null;
  const n = top.downstream.length;
  const later = n - top.direct.length;
  return (
    <section aria-label="What to do first" className="max-w-3xl">
      <h2 className="title text-[clamp(1.95rem,3.9vw,3.4rem)]! leading-[0.98]!">
        {top.yours ? "One answer from you" : top.kind === "loop" ? "People waiting for each other" : root.title} is holding up {n} {n === 1 ? "task" : "tasks"}.
      </h2>
      <p className="mt-2.5 text-soft">
        {state.tasks.filter((t) => top.downstream.includes(t.id)).map((t) => t.title).join(", ")}.{" "}
        {later > 0 && `${top.direct.length} can go on after that, and ${later} may follow. `}{top.overdue > 0 && `${top.overdue} already past the promised day.`}
      </p>
      <a href={`#task-${root.id}`} className="link mt-2 inline-flex min-h-11 items-center gap-2 font-semibold"><span className="pt-1">Go to {root.title}</span><Icon name="down" size={18} /></a>
    </section>
  );
}

/** Around New Year: the answers you still owe, the one that frees the most first. Closing it is remembered here. */
export function NewYear({ state }: { state: AppState }) {
  const found = yearEnd(state);
  const key = `new-year:${found?.year}:${state.kind}`;
  const [closed, setClosed] = useState(() => { try { return localStorage.getItem(key) !== null; } catch { return false; } });
  if (!found || closed) return null;
  return (
    <section aria-label="Purana saal, purane kal" className="sheet torn max-w-3xl px-5 pt-7 pb-4">
      <h2 lang="hi-Latn" className="headline text-2xl leading-none">Purana saal, purane kal</h2>
      <p className="mt-2"><T k="yearLine" /></p>
      <ol className="mt-2 list-decimal ps-5">
        {found.owed.slice(0, 5).map((t) => <li key={t.id}><a href={`#task-${t.id}`} className="link inline-flex min-h-11 items-center font-semibold"><bdi>{t.question ?? t.title}</bdi></a></li>)}
      </ol>
      <button className="button-quiet" onClick={() => { try { localStorage.setItem(key, "1"); } catch { /* Closed for this visit. */ } setClosed(true); }}><T k="yearClose" /></button>
    </section>
  );
}

/** Asked once, after you answered something you'd put off. */
export function WhatHelped({ taskId, onDone }: { taskId: string; onDone: () => void }) {
  const [opened] = useState(() => triedFor(taskId));
  const over = () => { forgetTried(taskId); onDone(); };
  if (!opened.length) return null;
  return (
    <section aria-label="Kis se kaam bana?" className="sheet flex max-w-3xl flex-col gap-3 px-4 py-4">
      <h2 lang="hi-Latn" className="headline text-2xl leading-none">Kis se kaam bana?</h2>
      <div lang="hi-Latn" className="flex flex-wrap gap-2.5">
        {opened.map((w) => <button key={w} className="button-line" onClick={() => { itHelped(w); over(); }}>{HELP[w]}</button>)}
        <button className="button-quiet" onClick={over}>Bas kar diya</button>
      </div>
      <p className="text-sm text-soft"><T k="helpedWhy" /></p>
    </section>
  );
}

/** Today in a few sentences. You read it, or press Listen. It never plays by itself. */
export function Briefing({ state, workspace }: { state: AppState; workspace: Workspace }) {
  const { busy, problem, attempt } = useAttempt();
  const [sound, setSound] = useState<{ audio: Artifact; of: string } | null>(null);
  const { words, lang } = useWords();
  const text = briefText(briefFacts(state), lang === "hi-IN" ? "hi-IN" : "en-IN");
  const speech = workspace.features.speech;
  const key = `${workspace.audioLang} ${text}`;
  const fresh = sound?.of === key ? sound.audio : null; // the board moved on, so the old sound is out of date
  return (
    <section aria-labelledby="short" className="sheet torn px-5 pt-7 pb-5">
      <h2 id="short" lang={htmlLanguage(lang)} className="headline text-2xl">{words.short}</h2>
      <p lang={lang === "hi-IN" ? "hi" : "en"} className="mt-1.5">{text}</p>
      {fresh ? (
        <div className="mt-3">
          <Player autoPlay src={fresh.url} label={words.short} />
          <p lang={htmlLanguage(fresh.language)} className="mt-1 text-sm text-soft">{fresh.sample ? "Sample: a beep, not a real voice." : fresh.text}</p>
        </div>
      ) : !capability(normalizeLocale(workspace.audioLang)!, "tts").documented
        ? <p className="text-soft">{MESSAGES[lang].textOnly}</p> : speech.state !== "off" && (
        <button className="button-line mt-3" disabled={!!busy} lang={htmlLanguage(lang)} onClick={() => void attempt("Making it…", async () => {
          setSound({ audio: await api<Artifact>("/api/media/briefing", { lang: workspace.audioLang }), of: key });
        })}><Icon name="wave" />{busy || words.listen}</button>
      )}
      <p role="alert" className="mt-2 text-sm font-semibold empty:hidden">{problem}</p>
    </section>
  );
}

interface Latest { latest: { plan: TeammatePlan; sample: boolean; fresh: boolean } | null }
const ACTIONS: Record<string, string> = {
  wait: "Wait", wait_for_blocker: "Wait for someone else", prepare_owner_answer: "Needs your answer", ask_owner_if_done: "Ask yourself: is it done?",
  prepare_follow_up: "Follow up", owner_decides: "You decide",
};

/** An agent that Sarvam hosts reads the board and suggests. Our code has already thrown out what breaks a rule. */
export function Teammate({ state, workspace, onUse }: {
  state: AppState; workspace: Workspace;
  /** Puts a drafted answer in the box on the board, so you can check it there. */
  onUse: (draft: Proposal) => void;
}) {
  const { busy, problem, attempt } = useAttempt();
  const [got, setGot] = useState<Latest["latest"]>(null);
  const { job, follow, stop } = useJob(() => void attempt("", async () => setGot((await api<Latest>("/api/teammate")).latest)));
  const title = (id: string) => state.tasks.find((t) => t.id === id)?.title ?? "A task";
  const { state: works, why, instead } = workspace.features.teammate;
  useEffect(() => { // the last plan is still there after a reload. If it can't be read, you can ask again
    let here = true;
    api<Latest>("/api/teammate").then(({ latest }) => { if (here) setGot((g) => g ?? latest); }, () => {}); // also when today's share is used up
    return () => { here = false; };
  }, []);
  const drop = (d: Proposal, approve: boolean) => attempt("Saving…", async () => {
    await api(`/api/teammate/drafts/${d.id}`, { approve });
    setGot((g) => g && { ...g, plan: { ...g.plan, drafts: g.plan.drafts.map((x) => (x.id === d.id ? { ...x, state: approve ? "approved" : "rejected" } : x)) } });
  });
  return (
    <section aria-labelledby="mate" className="flex flex-col gap-3">
      <div>
        <h2 id="mate" className="headline text-2xl">Plan my day</h2>
        <p className="mt-1 text-soft">{works === "off" ? `${why} ${instead}`
          : "An agent on Sarvam Managed Agents reads your open tasks and drafts what to do. It can’t call, message or change anything."}</p>
      </div>
      {works !== "off" && !(job && job.waitMs > 0) && (
        <button className="button-line self-start" disabled={!!busy} onClick={() => void attempt("Starting…", async () => {
          setGot(null);
          follow(await api<JobView>("/api/teammate", {}));
        })}>{busy || (got ? "Ask again" : "Prepare my next steps")}</button>
      )}
      {job && (job.waitMs > 0 || job.problem) && <JobLine job={job} onStop={() => void stop()} />}
      {got && (
        <div className="sheet flex flex-col gap-3 p-5">
          <p className="text-sm text-soft">{got.sample ? "Sample: made by our own planner. No agent was asked." : "Suggested by the agent, checked against your board."}
            {!got.fresh && " Your board has changed since, so ask again."}</p>
          <ol className="flex flex-col gap-2">
            {got.plan.actions.map((a) => (
              <li key={a.taskId + a.action}><strong>{title(a.taskId)}: {ACTIONS[a.action] ?? a.action}.</strong> {a.why}</li>
            ))}
            {got.plan.actions.length === 0 && <li>It had nothing useful to add.</li>}
          </ol>
          {got.fresh && got.plan.drafts.filter((d) => d.state === "pending").map((d) => (
            <div key={d.id} className="border-t border-line pt-3">
              <p className="text-sm font-semibold">Draft for {title(d.taskId)}</p>
              <p>{d.text}</p>
              {d.warnings.map((w) => <p key={w} className="text-sm font-semibold">{w}</p>)}
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {d.kind === "answer" ? <button className="button" disabled={!!busy} onClick={() => onUse(d)}>Check and edit it</button>
                  : <button className="button" disabled={!!busy} onClick={() => void drop(d, true)}>Keep it</button>}
                <button className="button-line" disabled={!!busy} onClick={() => void drop(d, false)}>Not this one</button>
              </div>
            </div>
          ))}
          {got.plan.questions.map((q) => <p key={q}>It asks: {q}</p>)}
          {got.plan.dropped > 0 && <p className="text-sm text-soft">We threw away {got.plan.dropped} {got.plan.dropped === 1 ? "suggestion" : "suggestions"} that didn’t fit your board.</p>}
        </div>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </section>
  );
}

/** Everything that waits for a yes or no from you, in one place. Each one is decided on its own. */
export function ToCheck({ state, inbox }: { state: AppState; inbox: number }) {
  const asks = state.tasks.filter((t) => ["ask_you_if_done", "hand_back"].includes(state.plan[t.id]));
  if (asks.length + inbox === 0) return null;
  return (
    <section aria-labelledby="check">
      <h2 id="check" className="headline text-2xl">Waiting for your yes or no</h2>
      <ul className="mt-2 flex flex-col divide-y divide-line border-y border-line">
        {inbox > 0 && <li className="pt-3 pb-2"><Link href="/inbox" className="link font-semibold">{inbox} found in your inbox</Link></li>}
        {asks.map((t) => <li key={t.id} className="pt-3 pb-2"><a href={`#task-${t.id}`} className="link font-semibold">{t.title}</a>
          <span className="text-soft">{state.plan[t.id] === "hand_back" ? ", you decide" : ", is it done?"}</span></li>)}
      </ul>
    </section>
  );
}
