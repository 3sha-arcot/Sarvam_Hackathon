"use client";
// Practice page for lane B, with sample data. Not linked from anywhere.
import { useState } from "react";
import type { Turn } from "@/contracts/types";
import { Conversation, type Finished } from "@/voice/Conversation";
import { SAMPLE_CALL } from "@/voice/sample";

const START = { callId: "practice", mode: "voice" as const, variables: SAMPLE_CALL };

async function say(_text: string, turns: Turn[]) {
  const res = await fetch("/api/calls/practice", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ turns }),
  });
  if (!res.ok) throw new Error("No reply");
  return res.json();
}

export default function VoiceTest() {
  const [done, setDone] = useState<Finished | null>(null);
  const [round, setRound] = useState(0);
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Practice call</h1>
      <p>Sample data. You are the carpenter, and Riya is waiting for her kitchen cabinets.</p>
      <Conversation key={round} start={START} say={say} onEnd={setDone} />
      {done && (
        <>
          <button className="rounded-xl border border-foreground/30 px-4 py-3"
            onClick={() => { setDone(null); setRound(round + 1); }}>Start again</button>
          <details>
            <summary>What the app receives</summary>
            <pre className="overflow-x-auto text-xs">{JSON.stringify(done, null, 2)}</pre>
          </details>
        </>
      )}
    </main>
  );
}
