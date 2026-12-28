"use client";
import { defaultTiming, type Timing } from "@/core/progress";
import { Scenarios, Weekly } from "./Progress";
import { ResolveToday } from "./ResolveToday";
import { AskPakku, WhatIf } from "./AskPakku";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { addDays } from "@/core/dates";
import { api } from "./api";
import { useAttempt, useLoaded } from "./hooks";
import { usualSlip } from "@/core/slip";
import { pathTo, report, scenario, timeline, type RecoveryAdvice } from "@/core/recovery";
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
      <p className="font-bold">{advice.sample ? "Sample suggestion" : advice.plain ? "A simple tip from Kal Pakka" : "Sarvam suggestion"}</p>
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

/** How long people wait for you, from your own answers. */
function YourWait() {
  const { data } = useLoaded<{ wait: { days: number; answers: number } | null }>("/api/state/waits");
  if (!data?.wait) return null;
  const { days, answers } = data.wait;
  return <p className="mt-3 text-sm"><strong>{days ? `People usually wait ${days} ${days === 1 ? "day" : "days"} for your answer.` : "You usually answer the same day."}</strong>
    {" "}<span className="text-soft">From your last {answers} answers. Only you see this.</span></p>;
}

export function Recovery({ state, audioLang, offers, open }: {
  state: AppState; audioLang: Lang; open: (id: string) => void;
  offers?: { sent: string[]; propose: (id: string, day: string) => void };
}) {
  const { lang } = useWords();
  const [timings, setTimings] = useState<Record<string, Timing>>({});
  const [selected, select] = useState("");
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [days, setDays] = useState<Record<string, string>>({});
  const active = state.tasks.filter(t => t.status === "open");
  const goal = active.find(t => t.id === selected) ?? active[0];
  const timing = timings[goal?.id] ?? defaultTiming;
  const target = targets[goal?.id] ?? "";
  const { steps, problem } = pathTo(state.tasks, goal?.id);
  const plan = timeline(state.today, target, steps, days);
  const request = scenario(state, steps, target, days);
  const counts = report(state);
  const slip = usualSlip(state), end = steps.at(-1);
  const [padded, setPadded] = useState<Record<string, boolean>>({});
  const [reportOpen, setReportOpen] = useState(false);
  const format = new Intl.DateTimeFormat(htmlLanguage(lang), { timeZone: "Asia/Kolkata", calendar: "gregory", dateStyle: "medium" });
  const date = (iso: string) => format.format(new Date(iso + "T00:00:00Z"));
  const first = steps[0];
  const [chatOpen, setChatOpen] = useState(false);
  const proposed = plan && first && state.plan[first.id] === "call_them" && Number(days[first.id]) <= 60
    ? addDays(state.today, Number(days[first.id])) : null;
  const calculator = useRef<HTMLDetailsElement>(null);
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
      <details ref={calculator}>
      <summary className="cursor-pointer text-lg font-bold">Can I still meet my deadline?</summary>
      <div className="mt-3 grid min-w-0 gap-3 text-sm">
        {problem ? <p role="status">{problem === "loop" ? "People are waiting for each other. Resolve the loop before estimating." : "A prerequisite is unavailable. Check it before planning."}</p> : <>
          <label>Target date
            <input className="field mt-1 w-full min-w-0" type="date" min={state.today} value={target}
              onChange={e => setTargets({ ...targets, [goal.id]: e.target.value })} />
          </label>
          <p>Starting {date(state.today)}, how many calendar days does each step need after the last one? Include waiting time. Use 0 for same day.</p>
          {plan && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <h3 className="font-bold">Project timeline</h3>
            <span className="border-s-2 border-dashed border-thread-ink ps-2 text-xs font-semibold text-thread-ink">Target {date(target)}</span>
          </div>}
          {steps.map((t, i) => {
            const bar = plan?.bars[i];
            const duration = Number(days[t.id]);
            const update = (value: string) => setDays(old => ({ ...old, [t.id]: value }));
            return <div key={t.id} className="min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <label className="min-w-0 flex-1 basis-24 break-words font-semibold" htmlFor={`duration-${t.id}`}>
                  {i + 1}. <bdi>{t.title}</bdi>
                </label>
                <div className="flex items-center gap-1">
                  <button className="button-quiet min-h-11 w-10 px-0!" aria-label={`Shorten ${t.title} by one day`}
                    disabled={!bar || duration <= 0} onClick={() => update(String(duration - 1))}>−</button>
                  <input id={`duration-${t.id}`} className="field w-17! px-1! text-center" type="number" min="0" max="365" step="1" placeholder="Days"
                    value={days[t.id] ?? ""} onChange={e => update(e.target.value)} />
                  <button className="button-quiet min-h-11 w-10 px-0!" aria-label={`Extend ${t.title} by one day`}
                    disabled={!bar || duration >= 365} onClick={() => update(String(duration + 1))}>+</button>
                </div>
              </div>
              {plan && bar && <>
                <div className="relative mx-1 my-2 h-2 rounded-full bg-line" aria-hidden="true">
                  <div className={bar.duration ? "absolute h-2 rounded-full bg-foreground" : "absolute size-2.5 -translate-x-1/2 rotate-45 bg-foreground"}
                    style={{ left: `${100 * bar.start / plan.span}%`, ...(bar.duration && { width: `${100 * bar.duration / plan.span}%` }) }} />
                  <div className="absolute -top-1 h-4 border-s-2 border-dashed border-thread-ink" style={{ left: `${100 * plan.deadline / plan.span}%` }} />
                </div>
                <div className="flex flex-wrap justify-between gap-1 text-xs text-soft">
                  <span>{bar.duration ? `${date(bar.from)} → ${date(bar.until)}` : `Milestone · ${date(bar.from)}`}</span>
                  {bar.until > target && <strong>Past target</strong>}
                </div>
              </>}
            </div>;
          })}
          <div aria-live="polite" className="border-t border-line pt-3">
            {plan ? <>
              <p className="text-lg font-bold">{plan.slack < 0 ? "At risk" : plan.slack === 0 ? "Just in time" : "On track"} · {date(plan.finish)}</p>
              <p>{plan.slack < 0 ? `Save ${-plan.slack} ${plan.slack === -1 ? "day" : "days"} or move the target.` : `Start by ${date(plan.latestStart)}.`}</p>
              <p>Start two days later and finish {date(plan.delayed)}.</p>
              {slip && slip.days > 0 && end && <div className="my-2 rounded-control bg-paper p-3">
                <p>Your last {slip.tasks} finished tasks usually moved {slip.days} {slip.days === 1 ? "day" : "days"}.</p>
                {padded[goal.id] ? <p role="status" className="font-semibold">{`Added to ${end.title}. No promise changed.`}</p>
                  : Number(days[end.id]) + slip.days <= 365 && <button className="link min-h-11 font-semibold" onClick={() => {
                    setDays(old => ({ ...old, [end.id]: String(Number(old[end.id]) + slip.days) }));
                    setPadded(old => ({ ...old, [goal.id]: true }));
                  }}>Add {slip.days} {slip.days === 1 ? "day" : "days"} to this estimate</button>}
              </div>}
              <button className="link min-h-11 text-start font-semibold" onClick={() => open(first.id)}><span>First step</span> · <bdi>{first.question || first.title}</bdi></button>
              {proposed && offers && !offers.sent.includes(first.id) &&
                <button className="button-line mb-2 w-full" onClick={() => offers.propose(first.id, proposed)}>
                  {`Suggest ${date(proposed)} for ${first.title}`}
                </button>}
              {steps.length <= 30 && <Advice key={JSON.stringify(request)} slack={plan.slack} request={request} titles={steps.map(t => t.title)} />}
            </> : <p>Choose today or later and fill in every step with 0–365 whole days.</p>}
          </div>
          {plan && steps.length > 1 && <ResolveToday key={JSON.stringify([target, plan.bars.map(b => [b.task.id, b.duration])])}
            plan={plan} date={date} />}
          {plan && <WhatIf timing={timing} update={v => setTimings({ ...timings, [goal.id]: v })} key={goal.id} steps={steps} days={days} plan={plan} date={date} />}
          <p className="text-soft">Save this estimate below to keep it. Promises and reminders stay unchanged.</p>
        </>}
      </div>
    </details></>}
    <Scenarios state={state} draft={plan && steps.length <= 30 ? {
      goal: goal.id, target, timing: { ...timing, choice: steps.some(t => t.id === timing.choice) ? timing.choice : "" }, days: Object.fromEntries(steps.map(t => [t.id, days[t.id]])),
    } : null} restore={p => {
      select(p.goal);
      setTargets(old => ({ ...old, [p.goal]: p.target }));
      setDays(p.days);
      setTimings(old => ({ ...old, [p.goal]: p.timing }));
      if (calculator.current) {
        calculator.current.open = true;
        calculator.current.scrollIntoView({ block: "center" });
      }
    }} />
    <details onToggle={e => setReportOpen(e.currentTarget.open)} className={goal ? "mt-3 border-t border-line pt-3" : ""}>
      <summary className="cursor-pointer font-bold">My Kal report</summary>
      <dl className="mt-3 grid gap-2 text-sm">
        {Object.entries({ "Promises marked kept": counts.kept, "Marked missed": counts.missed,
          "Not yet verified": counts.unverified, "Tasks promised multiple dates": counts.rescheduled, "Tasks waiting on other work": counts.waiting,
          "Decisions waiting for you": counts.decisions }).map(([label, n]) =>
          <div className="flex justify-between gap-2" key={label}><dt>{label}</dt><dd className="font-bold tabular-nums">{n}</dd></div>)}
      </dl>
      {reportOpen && <YourWait />}
      <Weekly state={state} />
    </details>
  </section>;
}
