"use client";
import { useRef, useState } from "react";
import type { Lang } from "@/contracts/extras";
import type { CallResult, CallStart } from "@/contracts/types";
import { Conversation, type Finished } from "./Conversation";
import type { CallKind } from "./limits";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }).catch(() => { throw new Error("We can’t reach Kal Pakka. Check your internet and try again."); });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

/** Books a call when they choose to talk or type, holds it, then hands back what it changed. */
export function CallPanel({ taskId, kind = "story", language, suggestions, onResult }: {
  taskId: string; kind?: CallKind; language?: Lang; suggestions?: string[][]; onResult: (r: CallResult) => void;
}) {
  const callId = useRef(""); // the end of a voice call must see the newest one, whenever it comes
  const [finished, setFinished] = useState<Finished | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function book(typed: boolean) {
    const start = await post<CallStart>("/api/calls", { taskId, typed });
    callId.current = start.callId;
    return start;
  }
  async function finish(result: Finished) {
    setFinished(result); // kept, so a failed save can be tried again
    setBusy(true);
    setError("");
    try {
      onResult(await post<CallResult>(`/api/calls/${callId.current}/finish`, {
        turns: result.turns, ...(result.interactionId && { interactionId: result.interactionId }),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Conversation book={book} language={language} kind={kind} suggestions={suggestions} onEnd={finish}
        say={(text, turns) => post(`/api/calls/${callId.current}/say`, { text, turns: turns.slice(0, -1) })} />
      {finished && busy && <p role="status" className="headline text-center text-2xl">Reading what they said…</p>}
      {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
      {finished && error && <button className="button" onClick={() => finish(finished)}>Try again</button>}
    </div>
  );
}
