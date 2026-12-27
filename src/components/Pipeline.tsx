"use client";
import Link from "next/link";
import { useState } from "react";
import type { Outcome, Reply } from "@/contracts/types";
import { resolveDate } from "@/core/dates";
import { handleReply } from "@/core/planner";
import { CODE, Shell } from "./Shell";
import { flows } from "./pipeline-data";

const examples: [Reply, string][] = [
  ["blocked", "Wiring nahi hui"], ["firm", "Kal tak pakka"], ["vague", "Ho jayega"],
  ["done", "Ho gaya"], ["refused", "Nahi kar paunga"], ["opt_out", "Dobara call mat karna"],
];

function ReplyDemo() {
  const [reply, choose] = useState<Reply>("blocked");
  const [confidence, setConfidence] = useState(90);
  const day = reply === "firm" ? resolveDate({ word: "kal", tense: "future", inDays: null, dayOfMonth: null }, "2026-12-23") : null;
  const action = handleReply(reply, confidence / 100, day);
  const outcomes: Record<Outcome, string> = {
    save_new_date: `Record the new date · ${day}`,
    ask_who_is_blocking: "Ask who needs to finish the wiring.",
    confirm_with_you: "Check with you before marking the job done.",
    tell_you: "Tell you the worker declined.",
    try_again_later: "Leave the date open. Check again when allowed.",
    never_call_again: "Stop calling this contact across all tasks.",
    check_with_you: "Ask you to check the reply before proceeding.",
  };
  return <section aria-label="Reply simulator" className="grid gap-4 rounded-sheet border border-line bg-paper p-4 sm:p-5">
    <div>
      <h3 className="headline text-2xl">Try the decision rule</h3>
      <p className="mt-1 text-sm text-soft">Sample call · 23 December 2026. Pick a labelled reply and simulate the model’s confidence.</p>
    </div>
    <div className="grid grid-cols-2 gap-2">
      {examples.map(([kind, words]) => <button key={kind} type="button" lang="hi-Latn" aria-pressed={kind === reply}
        className="min-h-12 rounded-control border border-line p-2 text-sm font-semibold aria-pressed:bg-foreground aria-pressed:text-on-ink"
        onClick={() => choose(kind)}>{words}</button>)}
    </div>
    <label className="text-sm font-semibold">Simulated confidence · {confidence}%
      <input type="range" min="0" max="100" value={confidence} className="block h-9 w-full"
        onChange={e => setConfidence(Number(e.target.value))} />
    </label>
    <div role="status" className="border-s-4 border-thread ps-3">
      <p className="tag">{reply.replace("_", " ")}</p>
      <p className="mt-2 font-bold">{outcomes[action]}</p>
      <p className="mt-1 text-sm text-soft">Below 75%, Kal Pakka asks you to check. An opt-out always stops calls.</p>
    </div>
  </section>;
}

export function Pipeline({ live }: { live: boolean }) {
  const [selected, select] = useState(0);
  const flow = flows[selected];
  return <Shell here="help" workspace={null}>
    <main lang="en" dir="ltr" className="mx-auto w-full max-w-5xl">
      <h1 className="title text-[clamp(2rem,5vw,3.4rem)]!">How Kal Pakka uses Sarvam</h1>
      <p className="mt-3 max-w-2xl">Follow a promise from someone’s words to your next decision. These examples run locally. They never contact anyone, change your board or spend credits.</p>
      <p className="mt-3 text-sm text-soft">Site mode · {live ? "Live integrations enabled" : "Sample mode"} · <Link className="link" href="/help#works">Check feature availability</Link></p>
      <label className="mt-6 block max-w-md font-semibold">Explore a feature
        <select className="field mt-1 w-full" value={selected} onChange={e => select(Number(e.target.value))}>
          {flows.map((f, i) => <option key={f.name} value={i}>{f.name}</option>)}
        </select>
      </label>
      <div key={selected} className="mt-5 grid items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <section className="sheet torn min-w-0 p-5 sm:p-7">
          <p className="tag">Example · {flow.name}</p>
          <h2 className="headline mt-3 text-2xl">{flow.example}</h2>
          <ol className="my-6">
            {flow.steps.map(([tool, purpose, path], i) => <li key={tool + i} className="relative flex gap-3 pb-5 last:pb-0">
              {i < flow.steps.length - 1 && <span aria-hidden="true" className="absolute inset-y-0 start-4 border-s-2 border-dashed border-thread" />}
              <span aria-hidden="true" className="relative grid size-8 shrink-0 place-items-center rounded-full bg-foreground font-semibold text-on-ink">{i + 1}</span>
              <div className="min-w-0 pt-1">
                <h3 className="font-bold">{tool}</h3>
                <p className="my-1 text-sm">{purpose}</p>
                <a className="link break-all text-xs text-soft" href={`${CODE}/blob/main/src/${path}`}>View {path.split("/").at(-1)}</a>
              </div>
            </li>)}
          </ol>
          <Link href={flow.href} className="button">{flow.action}</Link>
        </section>
        {selected === 0 ? <ReplyDemo /> : <aside className="rounded-sheet border border-line bg-paper p-5">
          <h3 className="headline text-xl">Example result</h3>
          <p className="mt-2 border-s-4 border-thread ps-3">{flow.result}</p>
          <h3 className="mt-5 font-bold">What changes in sample mode?</h3>
          <p className="mt-2">The steps show how the live feature works. In sample mode, example responses or local rules stand in for Sarvam. Individual tools may also be switched off.</p>
          <button type="button" className="link mt-4 font-semibold" onClick={() => select(0)}>Try the call simulator</button>
        </aside>}
      </div>
    </main>
  </Shell>;
}
