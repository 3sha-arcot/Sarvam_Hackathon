"use client";
import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import type { MemoryResult } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { api } from "./api";
import { useAttempt, useLoaded, useWorkspace } from "./hooks";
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
      <main className="flex flex-col gap-6">
        <header>
          <h1 className="headline text-3xl leading-none">What did they say?</h1>
          <p className="mt-1.5 text-soft">Ask in any language. We look through what was promised on this board, and nowhere else.</p>
        </header>
        <form onSubmit={submit} className="flex gap-2">
          <label className="sr-only" htmlFor="question">Your question</label>
          <input dir="auto" id="question" className="field flex-1" maxLength={200} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={TRY[0]} />
          <button className="button" disabled={!!busy || !board || !question.trim()}>Search</button>
        </form>
        {!result && board && (
          <div className="flex flex-wrap gap-2">
            {TRY.map((q) => <button key={q} className="button-line" disabled={!!busy} onClick={() => { setQuestion(q); void ask(q); }}>{q}</button>)}
          </div>
        )}
        <p role="status" className="empty:hidden">{busy}</p>
        <p role="alert" className="font-semibold empty:hidden">{problem || broken}</p>
        {result && !busy && (
          <section aria-live="polite" className="flex flex-col gap-4">
            {result.got.answer && (
              <div className="rounded-xl bg-paper p-4">
                <p className="text-lg">{result.got.answer.text}</p>
                <p className="mt-1 text-sm text-soft">Written by Sarvam from the quotes marked below. The quotes are what counts.</p>
              </div>
            )}
            {result.got.hits.length === 0 && <p>We found nothing about “{result.asked}” on this board.</p>}
            <ol className="flex flex-col gap-4">
              {result.got.hits.map((h) => (
                <li key={h.id} className="border-t-2 border-foreground pt-2">
                  <blockquote className="text-xl leading-snug font-bold">“{h.quote}”</blockquote>
                  <p className="text-soft">{h.contactName ?? "You"}{h.saidOn && `, on ${longDate(h.saidOn)}`}, about <Link className="underline underline-offset-4" href={`/board#task-${h.taskId}`}>{h.title}</Link>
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
