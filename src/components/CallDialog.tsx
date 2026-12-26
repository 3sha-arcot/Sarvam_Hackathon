"use client";
import { useState } from "react";
import type { Lang } from "@/contracts/extras";
import type { AppState, CallResult, Task } from "@/contracts/types";
import { CallPanel } from "@/voice/CallPanel";
import { CallOutcome } from "./CallOutcome";
import { Dialog } from "./Dialog";
import { whatChanged } from "./outcomes";
import { scriptsToTry } from "./story";
import { useWords } from "./Locale";
import { who } from "./words";

interface Props { task: Task; language?: Lang; onState: (state: AppState) => void; onClose: (finished: boolean) => void }

/** One call, from "Call the carpenter" to what it changed. */
export function CallDialog({ task: before, language, onState, onClose }: Props) {
  const [task] = useState(before); // the board moves on while this is open
  const [result, setResult] = useState<CallResult | null>(null);
  const { lang, msg } = useWords();
  const them = who(task.contactName);

  function show(r: CallResult) {
    onState(r.state);
    setResult(r);
  }
  return (
    <Dialog title={result ? whatChanged(result, task).title : `${msg.call} ${lang === "en-IN" ? them : task.contactName ?? ""}`} careful={!result} onClose={() => onClose(result !== null)}>
      {result ? <CallOutcome key={result.outcome} task={task} result={result} onState={onState} onResult={show} onClose={() => onClose(true)} /> : (
        <>
          <p lang="en" dir="ltr" className="mb-5">This is a demo, so nobody’s phone rings. <strong>You play <bdi>{them}</bdi></strong> and answer about <bdi>{task.title}</bdi>.</p>
          <CallPanel taskId={task.id} language={language} suggestions={scriptsToTry(task)} onResult={show} />
        </>
      )}
    </Dialog>
  );
}
