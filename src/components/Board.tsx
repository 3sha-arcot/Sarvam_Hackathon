"use client";
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import type { Proposal } from "@/contracts/extras";
import type { AppState, Task } from "@/contracts/types";
import { riskOf } from "@/core/risk";
import { Leaf, TaskLeaf } from "./Leaf";
import { SpeakAnswer } from "./SpeakAnswer";
import { useWords } from "./Locale";
import { calendarDate } from "./messages";
import type { Words } from "./ui-words";
import { chains, nextStep, waitingForYou, who, type Act } from "./words";

/** Called when someone presses a button. `text` is your answer, and `draftId` is the draft it came from. */
export type OnAct = (task: Task, act: Act, text?: string, draftId?: string) => void;
/** What only works on a server with the new features. Without it, the board is as it was. */
export interface Extras {
  words: Words; canSpeak: boolean;
  onOpen: (task: Task) => void;
  /** Show only chains with a task that is late or in trouble. */
  onlyTrouble: boolean;
  /** A draft to put in the answer box. */
  draft: Proposal | null;
}
/** Late, or stuck right before its day. Rules decide this, and it never starts a call. */
export const inTrouble = (s: AppState, t: Task) => ["overdue", "high"].includes(riskOf(s.tasks, s.promises, t.id, s.today).level);
interface RowProps { state: AppState; task: Task; onAct: OnAct; busy: boolean; last?: boolean; fresh: boolean; extras?: Extras }

/** Every chain of tasks, from what you want down to what is holding it up. */
export function Board({ state, onAct, busy = false, fresh = [], extras }: {
  state: AppState; onAct: OnAct; busy?: boolean;
  /** Tasks that have just been added. They are shown arriving. */
  fresh?: string[];
  extras?: Extras;
}) {
  if (state.tasks.length === 0) {
    return <p className="text-soft">Nobody owes you anything yet. Add the first promise someone made you.</p>;
  }
  const shown = chains(state).filter(({ tasks }) => !extras?.onlyTrouble || tasks.some((t) => inTrouble(state, t)));
  return (
    <div className="flex flex-col gap-12">
      {shown.map(({ tasks, backTo }) => (
        <ol key={tasks[0].id} className="flex flex-col">
          {tasks.map((task, i) => (
            <li key={task.id} id={`task-${task.id}`} className="scroll-mt-6">
              {i > 0 && <Link past={task.status === "done"} fresh={fresh.includes(task.id)} />}
              {task.owner === "you" && task.status === "open"
                ? <You key={extras?.draft?.taskId === task.id ? extras.draft.id : ""} state={state} task={task} onAct={onAct} busy={busy} fresh={fresh.includes(task.id)} extras={extras} />
                : <Row state={state} task={task} onAct={onAct} busy={busy} fresh={fresh.includes(task.id)} extras={extras}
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
  <p className={`ms-[1.95rem] border-s-2 border-dashed border-soft/70 pt-2.5 pb-1.5 ps-[2.95rem] text-sm text-soft ${fresh ? "motion-safe:animate-grow" : ""}`}>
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

const More = ({ task, extras }: { task: Task; extras?: Extras }) => extras && (
  <button className="mt-1 cursor-pointer self-start text-sm text-soft underline underline-offset-4" onClick={() => extras.onOpen(task)}>
    {task.owner === "you" && task.answer ? extras.words.passOn : extras.words.more}<span className="sr-only">: {task.title}</span>
  </button>
);

function Row({ state, task, onAct, busy, last, fresh, extras }: RowProps) {
  const ref = useArrival(fresh);
  const { lang, msg } = useWords();
  const step = nextStep(state, task);
  const said = state.promises.findLast((p) => p.taskId === task.id);
  return (
    <div ref={ref} className={`flex gap-4 ${fresh ? "[animation-delay:250ms] motion-safe:animate-settle" : ""}`}>
      <div className="flex flex-col">
        <TaskLeaf task={task} />
        {!last && <span aria-hidden className="mt-1 ms-[1.95rem] flex-1 border-s-2 border-dashed border-soft/70" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-1">
        <h2 className="text-xl leading-tight font-bold"><bdi>{task.title}</bdi></h2>
        {task.contactName && <p className="text-soft"><bdi>{task.contactName}</bdi></p>}
        {said && task.status === "open" && (
          <p dir="ltr" lang="en" className="text-soft">{said.kept === false ? "Missed: " : "Promised: "}<bdi>“{said.words}”</bdi></p>
        )}
        <p>{lang === "en-IN" ? step.line :
          state.plan[task.id] === "call_them" ? msg.noDate :
          state.plan[task.id] === "wait" && task.due && task.due > state.today
            ? <>{msg.due} <bdi>{calendarDate(task.due, lang)}</bdi></>
            : <span lang="en" dir="ltr">{step.line}</span>}</p>
        {extras && inTrouble(state, task) && (
          <p className="border-s-4 border-foreground/60 ps-2 font-semibold">Needs a look: {riskOf(state.tasks, state.promises, task.id, state.today).reasons[0].line}</p>
        )}
        {step.acts.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {step.acts.map(({ act, label }, i) => (
              <button key={act} disabled={busy} className={i === 0 ? "button" : "button-line"} onClick={() => onAct(task, act)}>{lang === "en-IN" ? label :
                act === "call" ? <>{msg.call} <bdi>{task.contactName}</bdi></> :
                act === "done" ? msg.done : act === "not_done" ? msg.pending : label}</button>
            ))}
          </div>
        )}
        <More task={task} extras={extras} />
      </div>
    </div>
  );
}

/** "Asli kal: aap". The only red thing on the board. */
function You({ state, task, onAct, busy, fresh, extras }: RowProps) {
  const ref = useArrival(fresh);
  const { words } = useWords();
  const suggested = extras?.draft?.taskId === task.id ? extras.draft : null;
  const [draft, setDraft] = useState(suggested);
  const kept = `answer:${task.id}`; // an answer you haven't sent stays in this tab, even if you leave the page
  const [text, setText] = useState(() => suggested?.text ?? (typeof window === "undefined" ? "" : sessionStorage.getItem(kept) ?? ""));
  const id = useId();
  function write(words: string) {
    setText(words);
    sessionStorage.setItem(kept, words);
  }
  const nextPerson = state.tasks.find((t) => t.blockedBy === task.id)?.contactName;
  function send(e: SubmitEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    sessionStorage.removeItem(kept);
    onAct(task, "answer", text.trim(), draft?.id);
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
        {extras?.canSpeak && <SpeakAnswer taskId={task.id} label={extras.words.speak} disabled={busy}
          onDraft={(d) => { setDraft(d); write(d.text); }} />}
        {draft && <DraftNote draft={draft} />}
        <input dir="auto" id={id} className="field" autoComplete="off" maxLength={300} value={text}
          onChange={(e) => write(e.target.value)} placeholder="Fridge ke paas, do switch" />
        <button className="button" disabled={busy || !text.trim()}>{words.send}</button>
        {nextPerson && <p className="text-sm text-soft">We&rsquo;ll tell {who(nextPerson)} on the next call.</p>}
        <More task={task} extras={extras} />
      </form>
    </section>
  );
}

/** Reminds you that this is a draft, and shows what to look at before you send it. */
const DraftNote = ({ draft }: { draft: Proposal }) => (
  <div className="rounded-xl bg-paper px-4 pt-3 pb-2 text-sm">
    <p className="font-semibold">{draft.sample ? "Sample draft, not your words. Change it below." : "This is a draft. Check it and change it below."}</p>
    {draft.why && <p className="text-soft">We heard: “{draft.why}”</p>}
    {draft.warnings.map((w) => <p key={w} className="mt-1 font-semibold">{w}</p>)}
  </div>
);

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
