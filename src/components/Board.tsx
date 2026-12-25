"use client";
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import type { AppState, Task } from "@/contracts/types";
import { Leaf, TaskLeaf } from "./Leaf";
import { chains, nextStep, waitingForYou, who, type Act } from "./words";

/** Called when someone presses a button. `text` is your answer, for a task that waits for you. */
export type OnAct = (task: Task, act: Act, text?: string) => void;
interface RowProps { state: AppState; task: Task; onAct: OnAct; busy: boolean; last?: boolean; fresh: boolean }

/** Every chain of tasks, from what you want down to what is holding it up. */
export function Board({ state, onAct, busy = false, fresh = [] }: {
  state: AppState; onAct: OnAct; busy?: boolean;
  /** Tasks that have just been added. They are shown arriving. */
  fresh?: string[];
}) {
  if (state.tasks.length === 0) {
    return <p className="text-soft">Nobody owes you anything yet. Add the first promise someone made you.</p>;
  }
  return (
    <div className="flex flex-col gap-12">
      {chains(state).map(({ tasks, backTo }) => (
        <ol key={tasks[0].id} className="flex flex-col">
          {tasks.map((task, i) => (
            <li key={task.id}>
              {i > 0 && <Link past={task.status === "done"} fresh={fresh.includes(task.id)} />}
              {task.owner === "you" && task.status === "open"
                ? <You state={state} task={task} onAct={onAct} busy={busy} fresh={fresh.includes(task.id)} />
                : <Row state={state} task={task} onAct={onAct} busy={busy} fresh={fresh.includes(task.id)}
                    last={i === tasks.length - 1 && !backTo} />}
            </li>
          ))}
          {backTo && <li><Link /><p className="pl-20 font-semibold">{backTo.title}, shown above</p></li>}
        </ol>
      ))}
    </div>
  );
}

const Link = ({ past = false, fresh = false }: { past?: boolean; fresh?: boolean }) => (
  <p className={`ml-[1.95rem] border-l-2 border-dashed border-soft/70 pt-2.5 pb-1.5 pl-[2.95rem] text-sm text-soft ${fresh ? "motion-safe:animate-grow" : ""}`}>
    {past ? "was waiting for" : "waiting for"}
  </p>
);

/** Brings something that has just been added into view. On a phone it's often below the fold. */
function useArrival(fresh: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (fresh) ref.current?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  }, [fresh]);
  return ref;
}

function Row({ state, task, onAct, busy, last, fresh }: RowProps) {
  const ref = useArrival(fresh);
  const step = nextStep(state, task);
  const said = state.promises.findLast((p) => p.taskId === task.id);
  return (
    <div ref={ref} className={`flex gap-4 ${fresh ? "[animation-delay:250ms] motion-safe:animate-settle" : ""}`}>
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
function You({ state, task, onAct, busy, fresh }: RowProps) {
  const ref = useArrival(fresh);
  const [text, setText] = useState("");
  const id = useId();
  const nextPerson = state.tasks.find((t) => t.blockedBy === task.id)?.contactName;
  function send(e: SubmitEvent) {
    e.preventDefault();
    if (text.trim()) onAct(task, "answer", text.trim());
  }
  return (
    <section aria-label="Asli kal: aap" className="mt-1 flex flex-col items-start gap-5 sm:flex-row sm:gap-8">
      <div ref={ref}>
        {fresh ? <TurningLeaf title={task.title} /> : <YouLeaf title={task.title} />}
      </div>
      <form onSubmit={send} className={`flex w-full min-w-0 flex-1 flex-col gap-3 ${fresh ? "motion-safe:animate-rise" : ""}`}>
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

const YouLeaf = ({ title }: { title: string }) => <Leaf big look="you" top="ASLI KAL" middle="AAP" bottom={title} />;

/** Just another "kal", until it turns over. Without motion it's red from the start. */
const TurningLeaf = ({ title }: { title: string }) => (
  <div className="perspective-[900px] [animation-delay:250ms] motion-safe:animate-settle">
    <div className="relative rotate-y-180 transform-3d motion-safe:animate-turn">
      <div className="absolute inset-0 backface-hidden"><Leaf big look="none" top="kab?" middle="kal" bottom={title} /></div>
      <div className="rotate-y-180 backface-hidden"><YouLeaf title={title} /></div>
    </div>
  </div>
);
