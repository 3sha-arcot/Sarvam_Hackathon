"use client";
import { useState } from "react";
import type { AppState, Task } from "@/contracts/types";
import { compare, delayWarning, type Topic } from "@/core/pakku";
import type { forecast } from "@/core/recovery";
import { labels } from "@/voice/labels";
import { RecordedReply } from "@/voice/RecordedReply";
import { useWords } from "./Locale";
import { api } from "./api";
import { useAttempt } from "./hooks";

type Plan = NonNullable<ReturnType<typeof forecast>>;
type Turn = { question: string; topic: Topic; sample?: boolean };
const shortcuts = [
  ["blocker", "Who’s blocking me?"], ["next", "What first?"], ["deadline", "When?"], ["risk", "Why at risk?"], ["compare", "What if?"],
] as const;

export function AskPakku({ state, goal, first, plan, date, open }: {
  state: AppState; goal: Task; first?: Task; plan: Plan | null;
  date: (iso: string) => string; open: (id: string) => void;
}) {
  const { lang } = useWords();
  const [question, type] = useState("");
  const [note, setNote] = useState("");
  const [recording, setRecording] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const { busy, problem, attempt, setProblem } = useAttempt();
  const risk = delayWarning(state, goal);
  const warnings = risk.reasons.join(" ") || "No current warning. Completion still needs confirmation.";
  const latest = turns.at(-1);
  function add(turn: Turn) {
    setTurns(old => [...old.slice(-2), turn]);
    setProblem("");
  }
  function ask() {
    if (busy || recording || !question.trim()) return;
    void attempt("Thinking…", async () => {
      const result = await api<{ topic: Topic; sample: boolean }>("/api/pakku", { question, previous: latest?.topic });
      add({ question, ...result });
      type(""); setNote("");
    });
  }
  function reply(topic: Topic) {
    if (topic === "risk") return `${risk.task.title} · ${warnings}`;
    if (topic === "deadline") return plan
      ? `Your estimate finishes on ${date(plan.finish)}. ${margin(plan.slack)}.`
      : (goal.due ? `The promised date is ${date(goal.due)}. ` : "No confirmed date. ") + "Add a target and step durations below to estimate completion.";
    if (topic === "compare") return plan ? `A two-day delay would move the finish to ${date(plan.delayed)}. Use What if below to try other changes.` : "Set a target and enter days for each step to compare alternatives below.";
    if (topic === "other") return "I can explain this task’s dates, blockers, risks and next step. I can’t make changes.";
    if (!first) return warnings;
    if (topic === "blocker") return first.id !== goal.id ? `The first unfinished dependency is “${first.title}”.` :
      first.owner === "you" ? "This is waiting for your decision." : "There’s no unfinished prerequisite recorded for this task.";
    const action = state.plan[first.id];
    if (action === "ask_you_if_done") return `Check whether “${first.title}” is already done before following up.`;
    if (action === "wait") return `Wait on “${first.title}” for now. The board allows no follow-up right now.`;
    if (action === "ask_you_for_input") return first.question || `Resolve “${first.title}” first.`;
    return `Review “${first.title}” first. The board shows the actions available for it.`;
  }
  return <div className="grid min-w-0 gap-3">
    <div className="rounded-control bg-paper p-3">
      <p className="font-bold">{{ high: "High delay risk", overdue: "Overdue", attention: "Watch this step", none: "No delay flags" }[risk.level]} · <bdi>{risk.task.title}</bdi></p>
      <p>{warnings}</p>
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      {shortcuts.map(([topic, text]) => <button type="button" className="link min-h-8" key={topic}
        disabled={!!busy || recording} onClick={() => add({ topic, question: text })}>{text}</button>)}
    </div>
    <div aria-live="polite" className="grid gap-2 empty:hidden">
      {turns.map((turn, i) => <div key={i} className="border-s-2 border-line ps-3 break-words">
        <p dir="auto" className="font-semibold">{turn.question}</p>
        <p>{turn.sample && "Sample · "}{reply(turn.topic)}</p>
      </div>)}
    </div>
    {latest && first && ["next", "blocker"].includes(latest.topic) &&
      <button type="button" className="link text-start" onClick={() => open(first.id)}>Go to <bdi>{first.title}</bdi></button>}
    <label>Question about <bdi>{goal.title}</bdi>
      <input className="field mt-1 w-full" maxLength={500} dir="auto" disabled={!!busy || recording}
        placeholder="Kab tak ready hoga?" value={question} onChange={e => type(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) ask(); }} />
    </label>
    <p className="text-xs text-soft">Closing this panel clears the chat. In live mode Sarvam reads your question and previous topic. The board supplies the facts. Answers are in English.</p>
    <RecordedReply to="/api/pakku" language={lang} words={{ ...labels[lang], record: "Record question" }}
      disabled={!!busy} onBusy={setRecording} onDraft={(text, about) => { type(text); setNote(about); }} />
    {note && <p>{note}</p>}
    <button className="button" disabled={!!busy || recording || !question.trim()} onClick={ask}>{busy || "Ask Pakku"}</button>
    {problem && <p role="alert">{problem}</p>}
  </div>;
}

function margin(days: number) {
  return days === 0 ? "On target" : `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ${days < 0 ? "late" : "early"}`;
}

export function WhatIf({ steps, days, plan, date }: {
  steps: readonly Task[]; days: Record<string, string>; plan: Plan; date: (iso: string) => string;
}) {
  const [wait, delay] = useState(2);
  const [choice, choose] = useState("");
  const [reduction, save] = useState(1);
  const options = steps.filter(t => Number(days[t.id]) > 0);
  const step = options.find(t => t.id === choice) ?? options[0];
  const limit = step ? Number(days[step.id]) : 0;
  const saved = Math.min(reduction, limit);
  const rows = compare(plan.finish, plan.slack, wait, saved);
  return <details className="border-t border-line py-2">
    <summary className="cursor-pointer font-bold">What if I change the timing?</summary>
    <div className="mt-3 grid gap-3">
      <label>Start delay in days · {wait}
        <input type="range" min="0" max="30" className="block w-full" value={wait} onChange={e => delay(Number(e.target.value))} />
      </label>
      {step && <>
        <label>Shorten one step
          <select className="field mt-1 w-full" value={step.id} onChange={e => choose(e.target.value)}>
            {options.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
        <label>Days saved · {saved} of {limit}
          <input type="range" min="0" max={limit} className="block w-full" value={saved} onChange={e => save(Number(e.target.value))} />
        </label>
      </>}
      <dl aria-live="polite" className="divide-y divide-line">
        {rows.slice(0, step ? 4 : 2).map((row, i) => <div key={i} className="flex justify-between gap-2 py-2">
          <dt>{["As planned", "Start later", "Shorter step", "Both changes"][i]}</dt>
          <dd className="text-end"><strong>{date(row.finish)}</strong><br />{margin(row.slack)}</dd>
        </div>)}
      </dl>
      <p className="text-soft">Only a comparison. No promises or reminders change.</p>
    </div>
  </details>;
}
