"use client";
import { useState } from "react";
import type { Proposal } from "@/contracts/extras";
import { api } from "./api";
import { HoldToSpeak } from "./HoldToSpeak";
import { useAttempt } from "./hooks";

/** Say it the way it comes to you. Sarvam Dictate writes it up, and you check it before anything is sent. */
export function SpeakAnswer({ taskId, label, disabled, onDraft }: {
  taskId: string; label: string; disabled: boolean; onDraft: (draft: Proposal) => void;
}) {
  const { busy, problem, setProblem, attempt } = useAttempt();
  const [open, setOpen] = useState(false);
  const send = (wav: Blob) => attempt("Writing it up…", async () => {
    const form = new FormData();
    form.set("taskId", taskId);
    form.set("audio", wav, "answer.wav");
    onDraft(await api<Proposal>("/api/intake/dictate", form));
    setOpen(false);
  });
  if (!open) return <button type="button" className="button-line" disabled={disabled} onClick={() => setOpen(true)}>{label}</button>;
  return (
    <div className="flex flex-col gap-2">
      <HoldToSpeak disabled={disabled || !!busy} maxSeconds={30} onSound={(wav) => void send(wav)} onProblem={setProblem} />
      <p className="text-sm text-soft">Up to 30 seconds, in any language. It goes to Sarvam to be written down. We don’t keep the sound.</p>
      <p role="status" className="text-sm empty:hidden">{busy}</p>
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </div>
  );
}
