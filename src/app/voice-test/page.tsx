"use client";
// Bare page for card B0: does a call work here? Not linked from anywhere.
import { useRef, useState } from "react";
import type { Turn } from "@/contracts/types";
import { connect, type Call } from "@/voice/connect";
import { describeToday } from "@/voice/script";

const SAMPLE = {
  customer_name: "Riya", task: "Kitchen cabinets", call_type: "first",
  today: describeToday("2026-12-28"), promise_history: "", customer_answer: "",
};

export default function VoiceTest() {
  const [state, setState] = useState("idle");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [note, setNote] = useState("");
  const agent = useRef<Call | null>(null);

  async function start() {
    setTurns([]);
    setNote("");
    setState("connecting");
    try {
      agent.current = await connect("practice", SAMPLE, {
        onState: setState,
        onTurn: (t) => setTurns((all) => [...all, t]),
        onEnd: ({ interactionId, dropped }) => {
          setState("idle");
          setNote(`${dropped ? "The call dropped." : "Call ended."} ID: ${interactionId ?? "none"}`);
        },
      });
    } catch (err) {
      setState("idle");
      setNote(err instanceof Error ? err.message : "The call couldn't start.");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Voice test</h1>
      <p>Sample data. You are the carpenter. The call is recorded and uses real credits.</p>
      <p role="status">State: {state}</p>
      {state === "idle"
        ? <button className="rounded border p-3" onClick={start}>Start call</button>
        : <button className="rounded border p-3" onClick={() => agent.current?.hangUp()}>End call</button>}
      {note && <p>{note}</p>}
      <ol className="flex flex-col gap-2">
        {turns.map((t, i) => <li key={i}><b>{t.who === "agent" ? "Agent" : "You"}:</b> {t.text}</li>)}
      </ol>
    </main>
  );
}
