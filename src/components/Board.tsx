"use client";
import { useId, useState, type SubmitEvent } from "react";
import type { AppState, Task } from "@/contracts/types";
import { Leaf, TaskLeaf } from "./Leaf";
import { chains, nextStep, waitingForYou, who, type Act } from "./words";

/** Called when someone presses a button. `text` is your answer, for a task that waits for you. */
export type OnAct = (task: Task, act: Act, text?: string) => void;
interface RowProps { state: AppState; task: Task; onAct: OnAct; busy: boolean; last?: boolean }

/** Every chain of tasks, from what you want down to what is holding it up. */
export function Board({ state, onAct, busy = false }: { state: AppState; onAct: OnAct; busy?: boolean }) {
  if (state.tasks.length === 0) {
    return <p className="text-soft">Nobody owes you anything yet. Add the first promise someone made you.</p>;
  }
  return (
    <div className="flex flex-col gap-12">
      {chains(state).map(({ tasks, backTo }) => (
        <ol key={tasks[0].id} className="flex flex-col">
          {tasks.map((task, i) => (
            <li key={task.id}>
              {i > 0 && <Link past={task.status === "done"} />}
              {task.owner === "you" && task.status === "open"
                ? <You state={state} task={task} onAct={onAct} busy={busy} />
                : <Row state={state} task={task} onAct={onAct} busy={busy} last={i === tasks.length - 1 && !backTo} />}
            </li>
          ))}
          {backTo && <li><Link /><p className="pl-20 font-semibold">{backTo.title}, shown above</p></li>}
        </ol>
      ))}
    </div>
  );
}

const Link = ({ past = false }: { past?: boolean }) => (
  <p className="ml-[1.95rem] border-l-2 border-dashed border-soft/70 pt-2.5 pb-1.5 pl-[2.95rem] text-sm text-soft">
    {past ? "was waiting for" : "waiting for"}
  </p>
);

function Row({ state, task, onAct, busy, last }: RowProps) {
  const step = nextStep(state, task);
  const said = state.promises.findLast((p) => p.taskId === task.id);
  return (
    <div className="flex gap-4">
      <div className="flex flex-col">
        <TaskLeaf task={task} />
        {!last && <span aria-hidden className="mt-1 ml-[1.95rem] flex-1 border-l-2 border-dashed border-soft/70" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
        <h2 className="text-xl leading-tight font-bold">{task.title}</h2>
        {task.contactName && <p className="text-soft">{task.contactName}</p>}
        {said && task.status === "open" && (
          <p className="text-soft">{said.kept === false ? "Missed: " : "Promised: "}“{said.words}”</p>
        )}
        <p>{step.line}</p>
        {step.acts.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {step.acts.map(({ act, label }, i) => (
              <button key={act} disabled={busy} className={i === 0 ? "button" : "button-line"} onClick={() => onAct(task, act)}>{label}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** "Asli kal: aap". The only red thing on the board. */
function You({ state, task, onAct, busy }: RowProps) {
  const [text, setText] = useState("");
  const id = useId();
  const nextPerson = state.tasks.find((t) => t.blockedBy === task.id)?.contactName;
  function send(e: SubmitEvent) {
    e.preventDefault();
    if (text.trim()) onAct(task, "answer", text.trim());
  }
  return (
    <section aria-label="Asli kal: aap" className="mt-1 flex flex-col items-start gap-5 sm:flex-row sm:gap-8">
      <Leaf big look="you" top="ASLI KAL" middle="AAP" bottom={task.title} />
      <form onSubmit={send} className="flex w-full min-w-0 flex-1 flex-col gap-3">
        <h2 className="headline text-3xl leading-[1.05]">
          <span className="sr-only">Asli kal: aap. </span>{waitingForYou(state, task)}
        </h2>
        <label htmlFor={id} className="text-lg font-bold">{task.question ?? `What should we tell them about “${task.title}”?`}</label>
        <input id={id} className="field" autoComplete="off" maxLength={300} value={text}
          onChange={(e) => setText(e.target.value)} placeholder="Fridge ke paas, do switch" />
        <button className="button" disabled={busy || !text.trim()}>Send my answer</button>
        {nextPerson && <p className="text-sm text-soft">We&rsquo;ll tell {who(nextPerson)} on the next call.</p>}
      </form>
    </section>
  );
}
