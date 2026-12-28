"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type SubmitEvent } from "react";
import type { Proposal } from "@/contracts/extras";
import type { AppState, Task } from "@/contracts/types";
import { progressOf } from "@/core/recovery";
import { riskOf } from "@/core/risk";
import { Icon } from "./icons";
import { Leaf, TaskLeaf } from "./Leaf";
import { MirrorButton } from "./MirrorDoor";
import { SpeakAnswer } from "./SpeakAnswer";
import { OneByOne } from "./OneByOne";
import { Stuck } from "./Stuck";
import { Hang, toneOf, Turn, type Tone } from "./Thread";
import { T, useWords } from "./Locale";
import { calendarDate } from "./messages";
import type { Words } from "./ui-words";
import { Mug, puppetFor } from "./Mug";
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
  /** Reply links, where they're set up. `sent` are the tasks still waiting for an answer. */
  links?: { sent: string[]; open: (task: Task) => void };
}
/** Late, or stuck right before its day. Rules decide this, and it never starts a call. */
export const inTrouble = (s: AppState, t: Task) => ["overdue", "high"].includes(riskOf(s.tasks, s.promises, t.id, s.today).level);
interface RowProps { state: AppState; task: Task; onAct: OnAct; busy: boolean; fresh: boolean; extras?: Extras; /** Null when nothing hangs below. */ tone: Tone | null }

/** Pages step to the side on a wide screen, but not for ever. */
const indent = (i: number) => ({ "--i": Math.min(i, 4) }) as CSSProperties;

/** Every chain of tasks, from what you want down to what is holding it up. */
export function Board({ state, onAct, busy = false, fresh = [], extras }: {
  state: AppState; onAct: OnAct; busy?: boolean;
  /** Tasks that have just been added. They are shown arriving. */
  fresh?: string[];
  extras?: Extras;
}) {
  const { review } = useWords();
  const [lit, setLit] = useState<string | null>(null); // the page you point at, and what it hangs from
  if (state.tasks.length === 0) return <p className="text-soft">{review.blank}</p>;
  const shown = chains(state).filter(({ tasks }) => !extras?.onlyTrouble || tasks.some((t) => inTrouble(state, t)));
  const found = state.tasks.find((t) => fresh.includes(t.id) && t.owner === "you" && t.status === "open");
  return (
    <div className="group/board flex flex-col gap-14 [--step:0px] md:[--step:4.75rem]">
      {found && <Spotlight key={found.id} />}
      {shown.map(({ tasks, backTo }) => {
        const from = tasks.findIndex((t) => t.id === lit);
        const { done, all } = progressOf(state.tasks, tasks[0].id);
        return (
          <div key={tasks[0].id}>
          {all > 1 && done > 0 && <p lang="hi-Latn" className="mb-3 font-semibold text-soft tabular-nums">{all} mein se {done} ho {done === 1 ? "gaya" : "gaye"}</p>}
          <ol className="flex flex-col" onPointerLeave={() => setLit(null)}>
            {tasks.map((task, i) => {
              const isNew = fresh.includes(task.id);
              const last = i === tasks.length - 1 && !backTo;
              const tone = toneOf(state, task);
              const row: RowProps = { state, task, onAct, busy, fresh: isNew, extras, tone: last ? null : tone };
              // The pages above the one you point at lose their colour, and only their thread fades. Paper never does, so it stays readable.
              // Pointing at the last one changes nothing: the whole chain leads there.
              const dim = i < from && from < tasks.length - 1;
              return (
                <li key={task.id} id={`task-${task.id}`} style={indent(i)} onPointerMove={(e) => { // a mouse that only rests here, because a window closed over it, isn't pointing
                  if (e.pointerType === "mouse" && (e.movementX || e.movementY) && tasks.length > 1) setLit(task.id);
                }}
                  className={`ms-[calc(var(--i)*var(--step))] [&_.lit]:transition-[filter] [&_.lit]:duration-300 [&_.thread]:transition-opacity [&_.thread]:duration-300 ${dim ? "[&_.lit]:grayscale [&_.thread]:opacity-25" : ""}`}>
                  {task.owner === "you" && task.status === "open"
                    ? <You key={extras?.draft?.taskId === task.id ? extras.draft.id : ""} {...row} /> : <Row {...row} />}
                  {!last && <Between tone={tone} fresh={!!tasks[i + 1] && fresh.includes(tasks[i + 1].id)} straight={i >= 4} />}
                </li>
              );
            })}
            {backTo && <li style={indent(tasks.length)} className="ms-[calc(var(--i)*var(--step))] ps-3 font-semibold">{`${backTo.title}, shown above`}</li>}
          </ol>
          </div>
        );
      })}
    </div>
  );
}

/** The thread from one page to the next, and what it means. */
const Between = ({ tone, fresh, straight }: { tone: Tone; fresh: boolean; straight: boolean }) => (
  <div className={`relative h-15 ps-8 ${straight ? "[--step:0px]" : ""}`}>
    <Turn tone={tone} className={`lit relative ${fresh ? "motion-safe:animate-grow" : ""}`} />
    <p className="absolute start-14 bottom-2 text-sm text-soft md:start-[calc(var(--step)+3.25rem)]">{tone === "past" ? "was waiting for" : "waiting for"}</p>
  </div>
);

/** The room goes dark for three seconds while the chain stays lit. Anything you do ends it, and nothing is ever blocked. */
function Spotlight() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const end = () => setOn(false);
    const events = ["keydown", "pointerdown", "wheel", "touchmove"] as const;
    events.forEach((e) => window.addEventListener(e, end, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, end));
  }, []);
  return on && <div aria-hidden className="spotlight" onAnimationEnd={() => setOn(false)} />;
}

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
  <button className="link mt-1 self-start py-1 text-sm text-soft hover:text-foreground" onClick={() => extras.onOpen(task)}>
    {task.owner === "you" && task.answer ? extras.words.passOn : extras.words.more}<span className="sr-only">: {task.title}</span>
  </button>
);

function Row({ state, task, onAct, busy, fresh, extras, tone }: RowProps) {
  const ref = useArrival(fresh);
  const { lang, msg } = useWords();
  const step = nextStep(state, task);
  const said = state.promises.findLast((p) => p.taskId === task.id);
  const over = task.status !== "open";
  const acts = step.acts.length > 0;
  const { t } = useWords();
  // A link is another way to make today's contact, and stays reachable until they answer it.
  const linked = !!extras?.links?.sent.includes(task.id);
  const puppet = puppetFor(task.contactName);
  const link = !over && !!extras?.links && (linked || step.acts.some(({ act }) => act === "call" || act === "remind"));
  return (
    <div ref={ref} className={`flex gap-4 sm:gap-6 ${fresh ? "[animation-delay:250ms] motion-safe:animate-settle" : ""}`}>
      <div className="lit relative flex flex-col">
        <TaskLeaf task={task} />
        {tone && <Hang tone={tone} className="ms-[1.6875rem] min-h-3 flex-1" />}
      </div>
      <div className={`sheet relative mb-1 flex min-w-0 max-w-2xl flex-1 flex-col gap-1 px-4 pt-4 pb-3.5 sm:px-5 ${acts ? "" : "bg-paper-2!"}`}>
        {puppet && <Mug who={puppet} joy={task.status === "done" || (!!task.due && !over)} className="absolute! end-2.5 -top-6 w-20! sm:end-4 sm:w-26!" />}
        <h2 className={`headline text-2xl leading-[1.08] ${puppet ? "pe-20 sm:pe-28" : ""} ${over ? "text-soft" : ""}`}><bdi>{task.title}</bdi></h2>
        {task.contactName && <p className="text-soft"><bdi>{task.contactName}</bdi></p>}
        {said && !over && (
          <p dir="ltr" lang="en" className="text-soft">{said.kept === false ? "Missed: " : "Promised: "}<bdi className={said.kept === false ? "line-through decoration-[1.5px]" : ""}>“{said.words}”</bdi></p>
        )}
        <p>{lang === "en-IN" ? step.line :
          state.plan[task.id] === "call_them" ? msg.noDate :
          state.plan[task.id] === "wait" && task.due && task.due > state.today
            ? <>{msg.due} <bdi>{calendarDate(task.due, lang)}</bdi></>
            : <span lang="en" dir="ltr">{step.line}</span>}</p>
        {extras && inTrouble(state, task) && (
          <p className="flex items-start gap-2 font-semibold"><Icon name="clock" size={18} className="mt-0.5 shrink-0" />
            <span>Needs a look: {riskOf(state.tasks, state.promises, task.id, state.today).reasons[0].line}</span></p>
        )}
        {acts && (
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {step.acts.map(({ act, label }, i) => (
              <button key={act} disabled={busy} className={i === 0 ? "button" : "button-line"} onClick={() => onAct(task, act)}>
                {(act === "call" || act === "remind") && <Icon name="phone" />}
                <span>{lang === "en-IN" ? label :
                  act === "call" ? <>{msg.call} <bdi>{task.contactName}</bdi></> :
                  act === "done" ? msg.done : act === "not_done" ? msg.pending : label}</span></button>
            ))}
          </div>
        )}
        {link && (
          <button className="link mt-1 flex min-h-11 items-center gap-2 self-start font-semibold" onClick={() => extras!.links!.open(task)}>
            <Icon name="share" size={18} className="-mt-1" />{t(linked ? "replyShow" : "replySend")}<span className="sr-only">: {task.title}</span></button>
        )}
        <More task={task} extras={extras} />
      </div>
    </div>
  );
}

/** "Asli kal: aap". The only red thing on the board. */
function You({ state, task, onAct, busy, fresh, extras, tone }: RowProps) {
  const ref = useArrival(fresh);
  const { words } = useWords();
  const suggested = extras?.draft?.taskId === task.id ? extras.draft : null;
  const [draft, setDraft] = useState(suggested);
  const kept = `answer:${task.id}`; // an answer you haven't sent stays in this tab, even if you leave the page
  const [text, setText] = useState(() => suggested?.text ?? (typeof window === "undefined" ? "" : sessionStorage.getItem(kept) ?? ""));
  const [picked, setPicked] = useState<{ sample: boolean; before: string } | null>(null); // a suggestion, and what it replaced
  const box = useRef<HTMLInputElement>(null);
  const id = useId();
  function write(words: string) {
    setText(words);
    sessionStorage.setItem(kept, words);
  }
  const next = state.tasks.find((t) => t.blockedBy === task.id && t.status === "open");
  const nextPerson = next?.contactName;
  function pick(words: string, sample: boolean) {
    setPicked({ sample, before: picked ? picked.before : text });
    setDraft(null);
    write(words);
    box.current?.focus();
  }
  function send(e: SubmitEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    sessionStorage.removeItem(kept);
    onAct(task, "answer", text.trim(), draft?.id);
  }
  return (
    <section aria-label="Asli kal: aap" className="lit relative flex flex-col items-start gap-6 sm:flex-row sm:gap-9">
      <div ref={ref} className="relative flex flex-col self-stretch">
        {fresh ? <TurningLeaf title={task.title} /> : <YouLeaf title={task.title} />}
        {tone && <Hang tone={tone} className="ms-[1.6875rem] min-h-3 flex-1 max-sm:hidden" />}
      </div>
      <div className={`sheet flex w-full max-w-xl min-w-0 flex-1 flex-col gap-3.5 px-4 pt-5 pb-4 sm:px-6 ${fresh ? "motion-safe:animate-rise" : ""}`}>
        <form onSubmit={send} className="flex flex-col gap-3.5">
          <h2 className="headline text-3xl leading-[1.05]">
            <span className="sr-only">Asli kal: aap. </span>{waitingForYou(state, task)}
          </h2>
          <label htmlFor={id} className="text-lg leading-snug font-bold">{task.question ?? `What should we tell them about “${task.title}”?`}</label>
          {extras?.canSpeak && <SpeakAnswer taskId={task.id} label={extras.words.speak} disabled={busy}
            onDraft={(d) => { setDraft(d); setPicked(null); write(d.text); }} />}
          {extras && task.question && <OneByOne taskId={task.id} question={task.question} onDone={(words) => pick(words, false)} />}
          {(draft || picked) && <DraftNote draft={draft ?? { sample: picked!.sample, why: "", warnings: [] }} />}
          <input ref={box} dir="auto" id={id} className="field" autoComplete="off" maxLength={300} value={text}
            onChange={(e) => write(e.target.value)} placeholder="Fridge ke paas, do switch" />
          {picked?.before && <button type="button" className="link min-h-11 self-start text-sm" onClick={() => { write(picked.before); setPicked(null); }}><T k="stuckUndo" /></button>}
          <button className="button" disabled={busy || !text.trim()}>{words.send}</button>
        </form>
        {nextPerson && <p className="text-sm text-soft">We&rsquo;ll tell {who(nextPerson)} on the next call.</p>}
        <MirrorButton />
        <Stuck task={task} waiting={next} full={!!extras} state={state} busy={busy} onPick={pick} onWrite={() => box.current?.focus()} />
        <More task={task} extras={extras} />
      </div>
    </section>
  );
}

/** Reminds you that this is a draft, and shows what to look at before you send it. */
const DraftNote = ({ draft }: { draft: Pick<Proposal, "sample" | "why" | "warnings"> }) => (
  <div className="rounded-control border border-dashed border-foreground/40 bg-paper-2 px-4 pt-3 pb-2 text-sm">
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
