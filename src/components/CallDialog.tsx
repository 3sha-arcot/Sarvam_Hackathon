"use client";
import { useState } from "react";
import type { AppState, CallResult, Task } from "@/contracts/types";
import { CallPanel } from "@/voice/CallPanel";
import { CallOutcome } from "./CallOutcome";
import { Dialog } from "./Dialog";
import { whatChanged } from "./outcomes";
import { linesToTry } from "./story";
import { who } from "./words";

interface Props { task: Task; onState: (state: AppState) => void; onClose: (finished: boolean) => void }

/** One call, from "Call the carpenter" to what it changed. */
export function CallDialog({ task: before, onState, onClose }: Props) {
  const [task] = useState(before); // the board moves on while this is open
  const [result, setResult] = useState<CallResult | null>(null);
  const them = who(task.contactName);

  function show(r: CallResult) {
    onState(r.state);
    setResult(r);
  }
  return (
    <Dialog title={result ? whatChanged(result, task).title : `Call ${them}`} careful={!result} onClose={() => onClose(result !== null)}>
      {result ? <CallOutcome key={result.outcome} task={task} result={result} onState={onState} onResult={show} onClose={() => onClose(true)} /> : (
        <>
          <p className="mb-4">This is a demo, so nobody’s phone rings. <strong>You play {them}</strong> and answer about {task.title.toLowerCase()}.</p>
          <CallPanel taskId={task.id} onResult={show} />
          <div className="mt-5 border-t border-foreground/20 pt-3">
            <h3 className="text-sm font-semibold">Not sure what to say? Try one of these.</h3>
            <ul className="mt-1.5 flex flex-col gap-1">
              {linesToTry(task).map((line) => <li key={line} className="text-lg leading-snug">“{line}”</li>)}
            </ul>
          </div>
        </>
      )}
    </Dialog>
  );
}
