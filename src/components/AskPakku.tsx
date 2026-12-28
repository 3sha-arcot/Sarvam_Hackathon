"use client";
import type { Timing } from "@/core/progress";
import { useState } from "react";
import type { AppState, Task } from "@/contracts/types";
import { boardAnswer, isBoardTopic } from "@/core/board-questions";
import { compare, delayWarning, margin, pakkuAnswer, type Topic } from "@/core/pakku";
import type { forecast } from "@/core/recovery";
import { LANGUAGES } from "@/core/languages";
import type { Artifact, Lang } from "@/contracts/extras";
import { labels } from "@/voice/labels";
import { RecordedReply } from "@/voice/RecordedReply";
import { useWords } from "./Locale";
import { api } from "./api";
import { useAttempt } from "./hooks";

type Plan = NonNullable<ReturnType<typeof forecast>>;
type Turn = { question: string; topic: Topic; sample?: boolean };
const boardShortcuts = [
  ["boardBlocker", "Biggest blocker?"], ["boardLate", "Overdue?"], ["boardToday", "Due today?"],
  ["boardMine", "Waiting on me?"], ["boardUndated", "No date?"],
] as const;
const shortcuts = [
  ["blocker", "Who’s blocking me?"], ["next", "What first?"], ["deadline", "When?"], ["risk", "Why at risk?"], ["compare", "What if?"],
] as const;

export function AskPakku({ state, goal, first, plan, audioLang, days, target, open }: {
  state: AppState; goal: Task; first?: Task; plan: Plan | null;
  audioLang: Lang; days: Record<string, string>; target: string; open: (id: string) => void;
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
  const evidence = latest && isBoardTopic(latest.topic) ? boardAnswer(state, latest.topic).tasks : [];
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
  const reply = (topic: Topic) => pakkuAnswer(state, goal, topic, plan);
  return <div className="grid min-w-0 gap-3">
    <div className="rounded-control bg-paper p-3">
      <p className="font-bold">{{ high: "High delay risk", overdue: "Overdue", attention: "Watch this step", none: "No delay flags" }[risk.level]} · <bdi>{risk.task.title}</bdi></p>
      <p>{warnings}</p>
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2">
      <p className="w-full font-bold">This task</p>
      {shortcuts.map(([topic, text]) => <button type="button" className="link min-h-8" key={topic}
        disabled={!!busy || recording} onClick={() => add({ topic, question: text })}>{text}</button>)}
    </div>
    <div className="flex flex-wrap gap-x-4 gap-y-2 rounded-control border border-line p-3">
      <p className="w-full font-bold">Whole board</p>
      {boardShortcuts.map(([topic, text]) => <button type="button" className="link min-h-8" key={topic}
        disabled={!!busy || recording} onClick={() => add({ topic, question: text })}>{text}</button>)}
    </div>
    <div aria-live="polite" className="grid gap-2 empty:hidden">
      {turns.map((turn, i) => <div key={i} className="border-s-2 border-line ps-3 break-words">
        <p dir="auto" className="font-semibold">{turn.question}</p>
        <p>{isBoardTopic(turn.topic) && <><strong>Whole board</strong> · </>}{turn.sample && <><span>Sample</span> · </>}<span>{reply(turn.topic)}</span></p>
      </div>)}
    </div>
    {evidence.length > 0 && <details key={latest?.topic}>
      <summary className="cursor-pointer font-semibold">Related tasks ({evidence.length})</summary>
      <ul className="divide-y divide-line">
        {evidence.map(task => <li key={task.id}>
          <button type="button" className="link w-full py-2 text-start break-words" onClick={() => open(task.id)}>
            <bdi>{task.title}</bdi> · <bdi>{task.owner === "you" ? "You" : task.contactName || "Unassigned"}</bdi>
            {task.due && " · " + task.due}
          </button>
        </li>)}
      </ul>
    </details>}
    {latest && !recording && <Playback key={JSON.stringify([latest.topic, reply(latest.topic), audioLang])}
      lang={audioLang} payload={{ id: goal.id, topic: latest.topic, expected: reply(latest.topic),
        estimate: isBoardTopic(latest.topic) ? null : plan && { target, days } }} />}
    {latest && first && ["next", "blocker"].includes(latest.topic) &&
      <button type="button" className="link text-start" onClick={() => open(first.id)}>{`Go to ${first.title}`}</button>}
    <label>{`Question about ${goal.title} or your whole board`}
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

function Playback({ lang, payload }: { lang: Lang; payload: object }) {
  const [clip, setClip] = useState<Artifact | null>(null);
  const { busy, problem, attempt } = useAttempt();
  if (!LANGUAGES[lang].voice) return <p>Text only in {LANGUAGES[lang].name}. Change Listening in Settings for audio.</p>;
  return <div className="grid min-w-0 gap-1">
    {clip ? <>
      <p dir="auto">{clip.sample ? "Sample audio · a beep only" : clip.text}</p>
      <audio className="w-full min-w-0" controls src={clip.url} aria-label="Pakku’s answer" />
    </> : <button type="button" className="button-line" disabled={!!busy}
      onClick={() => void attempt("Preparing audio…", async () => setClip(await api("/api/pakku/speak", { ...payload, lang })))}>
      {busy || `Listen to Pakku · ${LANGUAGES[lang].own}`}
    </button>}
    {!clip && <p className="text-xs text-soft">In live mode Sarvam reads the answer. Audio is saved on this board.</p>}
    {problem && <p role="alert">{problem}</p>}
  </div>;
}

export function WhatIf({ steps, days, plan, date, timing, update }: {
  timing: Timing; update: (value: Timing) => void;
  steps: readonly Task[]; days: Record<string, string>; plan: Plan; date: (iso: string) => string;
}) {
  const { wait, choice, reduction } = timing;
  const options = steps.filter(t => Number(days[t.id]) > 0);
  const step = options.find(t => t.id === choice) ?? options[0];
  const limit = step ? Number(days[step.id]) : 0;
  const saved = Math.min(reduction, limit);
  const rows = compare(plan.finish, plan.slack, wait, saved);
  return <details className="border-t border-line py-2">
    <summary className="cursor-pointer font-bold">What if I change the timing?</summary>
    <div className="mt-3 grid gap-3">
      <label>Start delay in days · {wait}
        <input type="range" min="0" max="30" className="block w-full" value={wait} onChange={e => update({ ...timing, wait: Number(e.target.value) })} />
      </label>
      {step && <>
        <label>Shorten one step
          <select className="field mt-1 w-full" value={step.id} onChange={e => update({ ...timing, choice: e.target.value })}>
            {options.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
        <label>Days saved · {saved} of {limit}
          <input type="range" min="0" max={limit} className="block w-full" value={saved} onChange={e => update({ ...timing, reduction: Number(e.target.value) })} />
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
