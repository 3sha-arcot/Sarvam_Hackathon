"use client";
import { useState } from "react";
import type { CallResult, CallStart } from "@/contracts/types";
import { Icon } from "@/components/icons";
import { Conversation, type Finished } from "./Conversation";
import type { CallKind } from "./limits";

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}

/** Books a call, holds it, then hands back what it changed. */
export function CallPanel({ taskId, kind = "story", suggestions, onResult }: {
  taskId: string; kind?: CallKind; suggestions?: string[][]; onResult: (r: CallResult) => void;
}) {
  const [start, setStart] = useState<CallStart | null>(null);
  const [finished, setFinished] = useState<Finished | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const book = () => attempt(async () => setStart(await post<CallStart>("/api/calls", { taskId })));
  const finish = (callId: string, result: Finished) => attempt(async () => {
    setFinished(result); // kept, so a failed save can be tried again
    onResult(await post<CallResult>(`/api/calls/${callId}/finish`, {
      turns: result.turns, ...(result.interactionId && { interactionId: result.interactionId }),
    }));
  });

  return (
    <div className="flex flex-col gap-4">
      {!start && <button className="button" disabled={busy} onClick={book}><Icon name="phone" />{busy ? "One moment…" : "Call now"}</button>}
      {start && (
        <Conversation start={start} kind={kind} suggestions={suggestions} onEnd={(r) => finish(start.callId, r)}
          say={(text, turns) => post(`/api/calls/${start.callId}/say`, { text, turns: turns.slice(0, -1) })} />
      )}
      {finished && busy && <p role="status" className="headline text-center text-2xl">Reading what they said…</p>}
      {error && <p role="alert" className="text-sm font-semibold">{error}</p>}
      {start && finished && error && (
        <button className="button" onClick={() => finish(start.callId, finished)}>Try again</button>
      )}
    </div>
  );
}
