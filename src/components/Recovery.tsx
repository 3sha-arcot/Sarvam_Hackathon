"use client";
import { AskPakku, WhatIf } from "./AskPakku";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { addDays } from "@/core/dates";
import { api } from "./api";
import { useAttempt } from "./hooks";
import { forecast, pathTo, report, scenario, type RecoveryAdvice } from "@/core/recovery";
import { htmlLanguage } from "./messages";
import { useWords } from "./Locale";

function Advice({ request, titles, slack }: { slack: number; request: ReturnType<typeof scenario>; titles: string[] }) {
  const [advice, setAdvice] = useState<RecoveryAdvice | null>(null);
  const { busy, problem, attempt } = useAttempt();
  const duration = advice ? Number(request.steps[advice.focus].days) : 0;
  const needed = Math.max(0, -slack);
  const saving = Math.min(needed, duration);
  const left = needed - saving;
  return <div className="mt-2 rounded-control bg-paper p-3">
    {advice ? <>
      <p className="font-bold">{advice.sample ? "Sample suggestion" : "Sarvam suggestion"}</p>
      <p className="mt-1 font-semibold"><bdi>{titles[advice.focus]}</bdi></p>
      <p>{advice.suggestion}</p>
      <p className="mt-2 text-soft">{advice.reason}</p>
      {saving > 0 && <p className="mt-2">
        If you can safely shorten this step from {duration} to {duration - saving} days, {left > 0
          ? `you still need to save ${left} more ${left === 1 ? "day" : "days"} elsewhere.`
          : "the estimate meets your target."}
      </p>}
      <p className="mt-2 text-xs">Review before acting. Nothing has been sent or rescheduled.</p>
    </> : <>
      <button type="button" className="button" disabled={!!busy}
        onClick={() => void attempt("Planning…", async () => setAdvice(await api("/api/recovery", request)))}>
        {busy || "Suggest a recovery plan"}
      </button>
      <p className="mt-2 text-xs text-soft">In live mode Sarvam reads the step titles, who owns each step, estimated days and time margin.</p>
      {problem && <p role="alert" className="mt-2">{problem}</p>}
    </>}
  </div>;
}

export function Recovery({ state, audioLang, offers, open }: {
  state: AppState; audioLang: Lang; open: (id: string) => void;
  offers?: { sent: string[]; propose: (id: string, day: string) => void };
}) {
  const { lang } = useWords();
  const [selected, select] = useState("");
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [days, setDays] = useState<Record<string, string>>({});
  const active = state.tasks.filter(t => t.status === "open");
  const goal = active.find(t => t.id === selected) ?? active[0];
  const target = targets[goal?.id] ?? "";
  const { steps, problem } = pathTo(state.tasks, goal?.id);
  const plan = forecast(state.today, target, steps, days);
  const request = scenario(state, steps, target, days);
  const counts = report(state);
  const format = new Intl.DateTimeFormat(htmlLanguage(lang), { timeZone: "Asia/Kolkata", calendar: "gregory", dateStyle: "medium" });
  const date = (iso: string) => format.format(new Date(iso + "T00:00:00Z"));
  const first = steps[0];
  const [chatOpen, setChatOpen] = useState(false);
  const proposed = plan && first && state.plan[first.id] === "call_them" && Number(days[first.id]) <= 60
    ? addDays(state.today, Number(days[first.id])) : null;
  const chat = useRef<HTMLDetailsElement>(null);
  const available = !!goal;
  useEffect(() => {
    function reveal() {
      if (location.hash !== "#ask-pakku" || !chat.current) return;
      chat.current.open = true;
      chat.current.scrollIntoView({ block: "start" });
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [available]);
  return <section lang="en" dir="ltr" aria-label="Project recovery" className="sheet torn min-w-0 px-4 pt-5 pb-4">
    {goal && <>
      <div className="mb-3 grid text-sm">
        <label>What needs to be ready?
          <select className="field mt-1 w-full min-w-0" value={goal.id} onChange={e => select(e.target.value)}>
            {active.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
      </div>
      <details id="ask-pakku" ref={chat} onToggle={e => setChatOpen(e.currentTarget.open)} className="scroll-mt-24 border-b border-line pb-3 mb-3">
        <summary className="cursor-pointer text-lg font-bold">Ask Pakku</summary>
        <div className="mt-3 text-sm">
          {chatOpen && <AskPakku key={goal.id} state={state} goal={goal} first={first} plan={plan} audioLang={audioLang} target={target} days={Object.fromEntries(steps.map(t => [t.id, days[t.id]]))} open={open} />}
        </div>
      </details>
      <details>
      <summary className="cursor-pointer text-lg font-bold">Can I still meet my deadline?</summary>
      <div className="mt-3 grid min-w-0 gap-3 text-sm">
        {problem ? <p role="status">{problem === "loop" ? "People are waiting for each other. Resolve the loop before estimating." : "A prerequisite is unavailable. Check it before planning."}</p> : <>
          <label>Target date
            <input className="field mt-1 w-full min-w-0" type="date" min={state.today} value={target}
              onChange={e => setTargets({ ...targets, [goal.id]: e.target.value })} />
          </label>
          <p>Starting {date(state.today)}, how many calendar days does each step need after the last one? Include waiting time. Use 0 for same day.</p>
          {steps.map((t, i) => <label key={t.id} className="flex items-center justify-between gap-2">
            <span>{i + 1}. <bdi className="break-words">{t.title}</bdi></span>
            <input className="field w-20! shrink-0" type="number" min="0" max="365" step="1" placeholder="Days"
              value={days[t.id] ?? ""} onChange={e => setDays({ ...days, [t.id]: e.target.value })} />
          </label>)}
          <div aria-live="polite" className="border-t border-line pt-3">
            {plan ? <>
              <p className="text-lg font-bold">{plan.slack < 0 ? "At risk" : plan.slack === 0 ? "Just in time" : "On track"} · {date(plan.finish)}</p>
              <p>{plan.slack < 0 ? `Save ${-plan.slack} ${plan.slack === -1 ? "day" : "days"} or move the target.` : `Start by ${date(plan.latestStart)}.`}</p>
              <p>Start two days later and finish {date(plan.delayed)}.</p>
              <button className="link min-h-11 text-start font-semibold" onClick={() => open(first.id)}>First step · <bdi>{first.question || first.title}</bdi></button>
              {proposed && offers && !offers.sent.includes(first.id) &&
                <button className="button-line mb-2 w-full" onClick={() => offers.propose(first.id, proposed)}>
                  Suggest {date(proposed)} for <bdi>{first.title}</bdi>
                </button>}
              {steps.length <= 30 && <Advice key={JSON.stringify(request)} slack={plan.slack} request={request} titles={steps.map(t => t.title)} />}
            </> : <p>Choose today or later and fill in every step with 0–365 whole days.</p>}
          </div>
          {plan && <WhatIf key={goal.id} steps={steps} days={days} plan={plan} date={date} />}
          <p className="text-soft">Estimates stay here until you leave the board. Promises and reminders stay unchanged.</p>
        </>}
      </div>
    </details></>}
    <details className={goal ? "mt-3 border-t border-line pt-3" : ""}>
      <summary className="cursor-pointer font-bold">My Kal report</summary>
      <dl className="mt-3 grid gap-2 text-sm">
        {Object.entries({ "Promises marked kept": counts.kept, "Marked missed": counts.missed,
          "Not yet verified": counts.unverified, "Tasks promised multiple dates": counts.rescheduled, "Tasks waiting on other work": counts.waiting,
          "Decisions waiting for you": counts.decisions }).map(([label, n]) =>
          <div className="flex justify-between gap-2" key={label}><dt>{label}</dt><dd className="font-bold tabular-nums">{n}</dd></div>)}
      </dl>
    </details>
  </section>;
}
