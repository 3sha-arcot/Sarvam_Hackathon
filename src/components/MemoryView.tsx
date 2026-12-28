"use client";
import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import type { MemoryResult } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { api } from "./api";
import { useAttempt, useLoaded, useWorkspace } from "./hooks";
import { PuppetPakku } from "./Mug";
import { Shell } from "./Shell";
import { longDate } from "./words";

const TRY = ["Cabinet kab tak bola tha?", "What did the electrician say?"];

/** "What did they say last time?" Always their own words first. */
export function MemoryView() {
  const { data: board, problem: broken } = useLoaded<AppState>("/api/state");
  const [workspace] = useWorkspace(board !== null);
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<{ asked: string; got: MemoryResult } | null>(null);
  const { busy, problem, attempt } = useAttempt();
  const ask = (q: string) => attempt("Looking…", async () => setResult({ asked: q, got: await api<MemoryResult>("/api/memory", { question: q }) }));
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (question.trim()) void ask(question.trim());
  }
  return (
    <Shell here="memory" workspace={workspace}>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-7 lg:pt-6">
        <header className="flex items-center gap-6">
          <div className="min-w-0 flex-1"><h1 className="title">What did they say?</h1>
          <p className="mt-3 text-soft">Ask in any language. We look through what was promised on this board, and nowhere else.</p></div>
          <PuppetPakku word="yaad hai" className="w-36! max-sm:hidden" />
        </header>
        <form onSubmit={submit} className="flex gap-2.5 max-[26rem]:flex-col">
          <label className="sr-only" htmlFor="question">Your question</label>
          <input dir="auto" id="question" className="field min-h-14 flex-1 text-xl" maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={TRY[0]} />
          <button className="button" disabled={!!busy || !board || !question.trim()}>Search</button>
        </form>
        {!result && board && (
          <div className="flex flex-wrap gap-2.5">
            {TRY.map((q) => <button key={q} className="button-line" disabled={!!busy} onClick={() => { setQuestion(q); void ask(q); }}>{q}</button>)}
          </div>
        )}
        <p role="status" className="headline text-2xl empty:hidden">{busy}</p>
        <p role="alert" className="font-semibold empty:hidden">{problem || broken}</p>
        {result && !busy && (
          <section aria-live="polite" className="flex flex-col gap-8">
            {result.got.answer && (
              <div className="border-s-[3px] border-thread ps-4">
                <p className="text-xl leading-snug">{result.got.answer.text}</p>
                <p className="mt-1 text-sm text-soft">Written by Sarvam from the quotes marked below. The quotes are what counts.</p>
              </div>
            )}
            {result.got.hits.length === 0 && <p>We found nothing about “{result.asked}” on this board.</p>}
            <ol className="flex flex-col gap-6">
              {result.got.hits.map((h) => (
                <li key={h.id} className="motion-safe:animate-arrive">
                  <blockquote dir="auto" className="sheet torn px-5 pt-7 pb-4 text-2xl leading-snug font-bold">“{h.quote}”</blockquote>
                  <p className="mt-2 text-soft"><bdi>{h.contactName ?? "You"}</bdi>{h.saidOn && <> · <bdi>{longDate(h.saidOn)}</bdi></>} · <Link className="link" href={`/board#task-${h.taskId}`}>{h.title}</Link>
                    {result.got.answer?.from.includes(h.id) && <strong className="text-foreground"> Used in the answer</strong>}</p>
                </li>
              ))}
            </ol>
            <p className="text-sm text-soft">{result.got.mode === "words" ? "Found by matching words only, so a question in another language may miss it."
              : "Found by meaning and by words. Something similar isn’t always the same thing."}</p>
          </section>
        )}
      </main>
    </Shell>
  );
}
