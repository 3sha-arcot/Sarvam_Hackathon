"use client";
import { useEffect, useId, useState } from "react";
import type { TaskEvent } from "@/contracts/extras";
import type { AppState, Task } from "@/contracts/types";
import type { SavedPlan } from "@/core/progress";
import { forecast, pathTo } from "@/core/recovery";
import { calendarDate } from "./messages";
import { useAccount } from "./account";
import { api } from "./api";
import { useAttempt } from "./hooks";
import { T, useWords } from "./Locale";
import { say } from "./pet/lines";
import { MIN } from "./pet/mood";
import { read, remindToAnswer } from "./pet/store";
import { helpedNow, inOrder, onAskWhy, tried, type Why } from "./stuck-store";
import { clock, readWhen } from "./pet/when";
import { useWide } from "./use-look";

/** Why you're putting it off. Each reason leads to a different kind of help. */
const WHY: { why: Why; words: string }[] = [
  { why: "decide", words: "Decide nahi ho raha" }, { why: "words", words: "Sawaal samajh nahi aaya" }, { why: "look", words: "Kuch dekhna padega" },
  { why: "later", words: "Abhi time nahi hai" }, { why: "mood", words: "Bas mann nahi hai" },
];
const timerOf = (taskId: string) => `two:${taskId}`;
function endOf(taskId: string): number | null {
  const at = typeof window === "undefined" ? 0 : Number(sessionStorage.getItem(timerOf(taskId)));
  return at > 0 ? at : null;
}

interface Props {
  state: AppState; task: Task;
  /** Who waits for this answer, if anyone. */
  waiting: Task | undefined;
  /** False on a server without the new features: then only the help that needs no server is offered. */
  full: boolean; busy: boolean;
  /** Puts a suggestion in the answer box. It sends nothing. */
  onPick: (text: string, sample: boolean) => void;
  /** Back to the answer box. */
  onWrite: () => void;
}

/** One question about what's in the way, and one small step for each answer. Nothing here changes the board. */
export function Stuck(p: Props) {
  const [open, setOpen] = useState(() => endOf(p.task.id) !== null);
  const [why, setWhy] = useState<Why | null>(() => (endOf(p.task.id) ? "look" : null)); // two minutes that are still running
  const [order] = useState(() => (typeof window === "undefined" ? WHY : inOrder(WHY, helpedNow()))); // the choices don't move while you look
  const shown = order.filter(({ why: is }) => p.full || !["decide", "words"].includes(is)).filter(({ why: is }) => is !== "words" || p.waiting);
  const { id } = p.task;
  useEffect(() => onAskWhy(id, () => setOpen(true)), [id]);
  const choose = (is: Why) => { if (why !== is) tried(id, is); setWhy(why === is ? null : is); };
  if (!open) return <button type="button" lang="hi-Latn" className="button-quiet self-start" onClick={() => setOpen(true)}>Abhi nahi</button>;
  const write = () => { setOpen(false); setWhy(null); p.onWrite(); };
  return (
    <section aria-label="Kya rok raha hai?" className="flex flex-col gap-3 border-t border-line pt-4">
      <h3 lang="hi-Latn" className="headline text-xl leading-none">Kya rok raha hai?</h3>
      <div role="group" aria-label="Kya rok raha hai?" lang="hi-Latn" className="flex flex-wrap gap-2">
        {shown.map(({ why: is, words }) => (
          <button key={is} type="button" aria-pressed={why === is} onClick={() => choose(is)}
            className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-4 pt-1 text-sm font-semibold ${why === is ? "border-foreground bg-foreground text-on-ink" : "border-line hover:border-foreground"}`}>{words}</button>
        ))}
      </div>
      {p.full && <PriceOfWaiting state={p.state} task={p.task} />}
      {why === "decide" && <TwoWays {...p} />}
      {why === "words" && p.waiting && <TheirWords taskId={p.waiting.id} />}
      {why === "look" && <TwoMinutes task={p.task} onFound={write} onLater={() => { tried(id, "later"); setWhy("later"); }} />}
      {why === "later" && <MyTime {...p} />}
      {why === "mood" && <Kindly {...p} />}
      <button type="button" lang="hi-Latn" className="link min-h-11 self-start text-sm text-soft" onClick={() => { setOpen(false); setWhy(null); }}>Rehne do</button>
    </section>
  );
}

/** What two days would cost, from days you typed and saved yourself. Without a saved plan it says nothing. */
function PriceOfWaiting({ state, task }: Pick<Props, "state" | "task">) {
  const { lang } = useWords();
  const [plans, setPlans] = useState<SavedPlan[]>([]);
  useEffect(() => {
    let gone = false;
    api<SavedPlan[]>("/api/scenarios").then((got) => { if (!gone) setPlans(got); }, () => {}); // it's only extra
    return () => { gone = true; };
  }, []);
  for (const plan of plans) {
    const { steps } = pathTo(state.tasks, plan.goal);
    const dates = steps.some((t) => t.id === task.id) && forecast(state.today, plan.target, steps, plan.days);
    if (!dates) continue;
    return <p className="border-s-2 border-foreground ps-3"><span className="font-semibold"><T k="priceNow" /> <bdi>{steps.at(-1)!.title}: {calendarDate(dates.finish, lang)}</bdi></span><br />
      <T k="priceLater" /> <bdi>{calendarDate(dates.delayed, lang)}</bdi> <span className="block text-sm text-soft"><T k="priceYours" /></span></p>;
  }
  return null;
}

function Kindly(p: Props) {
  const [line] = useState(() => say(read().voice, "stuck", {}));
  return <>
    <p role="status" lang="hi-Latn" className="text-lg leading-snug font-bold">{line}</p>
    {p.full ? <TwoWays {...p} /> : <button type="button" lang="hi-Latn" className="button-line self-start" onClick={p.onWrite}>Bas ek line</button>}
  </>;
}

interface Ways { options: string[]; sample: boolean }
const asked = new Map<string, Promise<Ways>>();
/** Asks once for each question, however often you look. A failed try can be made again. */
function waysFor({ id, question, title }: Task): Promise<Ways> {
  const key = `${id}:${question ?? title}`;
  const found = asked.get(key) ?? api<Ways>("/api/intake/options", { taskId: id });
  asked.set(key, found);
  found.catch(() => asked.delete(key));
  return found;
}

/** Two short answers to start from. */
function TwoWays({ task, busy: sending, onPick, onWrite }: Props) {
  const [got, setGot] = useState<Ways | null>(null);
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    let gone = false;
    waysFor(task).then((g) => { if (!gone) setGot(g); }, () => { if (!gone) setProblem(true); });
    return () => { gone = true; };
  }, [task]);
  if (problem) return <p role="alert" lang="hi-Latn" className="font-semibold">Sujhaav abhi nahi mil rahe. Aap khud likh sakte hain.</p>;
  if (!got) return <p role="status" className="text-sm text-soft"><T k="stuckLoading" /></p>;
  if (!got.options.length) return <p role="status" className="font-semibold"><T k="stuckOnlyYou" /></p>;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2.5">
        {got.options.map((o) => <button key={o} type="button" dir="auto" disabled={sending} className="button-line" onClick={() => onPick(o, got.sample)}>{o}</button>)}
        <button type="button" lang="hi-Latn" className="button-quiet" onClick={onWrite}>Kuch aur</button>
      </div>
      <p className="text-sm text-soft">{got.sample ? <strong><T k="stuckSample" /></strong> : <T k="stuckReads" />} <T k="stuckPick" /></p>
    </div>
  );
}

/** Their latest words about the work that waits for you. */
function TheirWords({ taskId }: { taskId: string }) {
  const [said, setSaid] = useState<TaskEvent[] | null>(null);
  const [problem, setProblem] = useState(false);
  useEffect(() => {
    let gone = false;
    api<TaskEvent[]>(`/api/tasks/${taskId}/history`)
      .then((events) => { if (!gone) setSaid(events.filter((e) => e.actor === "them" && e.quote).slice(-2)); }, () => { if (!gone) setProblem(true); });
    return () => { gone = true; };
  }, [taskId]);
  if (problem || said?.length === 0) return <p role="status" className="font-semibold"><T k="stuckNoWords" /></p>;
  if (!said) return <p role="status" className="skeleton h-12" />;
  return (
    <div>
      <p className="text-sm text-soft"><T k="stuckSaid" /></p>
      {said.map((e) => <blockquote key={e.id} dir="auto" className="mt-1 border-s-2 border-foreground ps-3 text-lg leading-snug font-bold">“{e.quote}”</blockquote>)}
    </div>
  );
}

/** Small enough to start. The end is kept in this tab, so leaving the page doesn't lose it. */
function TwoMinutes({ task, onFound, onLater }: { task: Task; onFound: () => void; onLater: () => void }) {
  const [end, setEnd] = useState(() => endOf(task.id));
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!end) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [end]);
  function run() {
    const at = Date.now(), until = at + 2 * MIN;
    sessionStorage.setItem(timerOf(task.id), String(until));
    setNow(at); setEnd(until);
  }
  const stop = (then: () => void) => () => { sessionStorage.removeItem(timerOf(task.id)); setEnd(null); then(); };
  if (!end) {
    return <div className="flex flex-col items-start gap-2">
      <p><T k="stuckTwo" /></p>
      <button type="button" lang="hi-Latn" className="button-line" onClick={run}>Bas do minute</button>
    </div>;
  }
  const left = Math.max(0, Math.ceil((end - now) / 1000));
  return (
    <div lang="hi-Latn" className="flex flex-col gap-2.5">
      {left > 0 && <p role="timer" className="headline text-3xl leading-none tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</p>}
      <p role="status" className="font-semibold">{left > 0 ? "Bas dekh lo. Mil jaye toh bata do." : "Do minute ho gaye. Mil gaya?"}</p>
      <div className="flex flex-wrap gap-2.5">
        <button type="button" className="button-line" onClick={stop(onFound)}>Mil gaya</button>
        {left === 0 && <button type="button" className="button-line" onClick={run}>Do minute aur</button>}
        <button type="button" className="button-quiet" onClick={stop(onLater)}>Baad mein</button>
      </div>
    </div>
  );
}

const AFTER = ["khaane ke baad", "chai ke saath", "kaam ke baad", "sone se pehle"];

/** "Khaane ke baad, raat 9 baje." A moment you'll notice, and a time Pakku can ring at. */
function MyTime({ task, waiting, state }: Props) {
  const sample = state.kind !== "own";
  const id = useId();
  const { t, lang } = useWords();
  const wide = useWide(), telegram = !!useAccount()?.user?.telegram;
  const [after, setAfter] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [asked, setAsked] = useState(false);
  const [set, setSet] = useState<{ due: number; at: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const { problem, attempt } = useAttempt();
  function save() {
    setAsked(true);
    const now = Date.now(), { due } = readWhen(typed, now);
    if (due === null || due <= now) return;
    remindToAnswer(task.id, `${after ? `${after}, ` : ""}jawab: ${(task.question ?? task.title).replace(/[\s?.!।]+$/u, "")}`, due);
    setSet({ due, at: now });
  }
  if (set) {
    const when = clock(set.due, set.at, lang);
    const line = `Namaste. “${waiting?.title ?? task.title}” ke liye mera jawab aapko ${clock(set.due, set.at, "en-IN")} tak mil jayega.`;
    return (
      <div role="status" className="flex flex-col items-start gap-2">
        <p className="font-semibold"><T k="stuckSet" /> <bdi>{when}</bdi>{after && <span lang="hi-Latn">, {after}</span>}.</p>
        <p className="text-sm text-soft"><T k={wide ? "stuckRingsHere" : "stuckRingsPhone"} />{telegram && <> <T k="stuckRingsTelegram" /></>}{sample && <> <T k="stuckRealClock" /></>}</p>
        {waiting && <button type="button" className="link min-h-11 text-sm" onClick={() => void attempt("…", async () => { await navigator.clipboard.writeText(line); setCopied(true); })}><T k={copied ? "replyCopied" : "stuckTell"} /></button>}
        {problem && <p dir="auto" className="text-sm">{line}</p>}
      </div>
    );
  }
  const { due } = readWhen(typed, Date.now()); // eslint-disable-line react-hooks/purity -- only to show when it would ring
  return (
    <div className="flex flex-col gap-3">
      <p className="font-semibold"><T k="stuckWhen" /></p>
      <div role="group" aria-label={t("stuckAfter")} lang="hi-Latn" className="flex flex-wrap gap-2">
        {AFTER.map((a) => <button key={a} type="button" aria-pressed={after === a} onClick={() => setAfter(after === a ? null : a)}
          className={`min-h-11 cursor-pointer rounded-control border-[1.5px] px-3 pt-1 text-sm font-semibold ${after === a ? "border-foreground bg-foreground/8" : "border-line hover:border-foreground"}`}>{a}</button>)}
      </div>
      <label htmlFor={id} className="label"><T k="stuckTime" /></label>
      <input id={id} dir="auto" autoComplete="off" maxLength={40} className="field -mt-2" placeholder="raat 9 baje" value={typed} aria-describedby={`${id}-when`}
        onChange={(e) => { setTyped(e.target.value); setAsked(false); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }} />
      <p id={`${id}-when`} role={asked ? "alert" : undefined} className={`text-sm ${asked ? "font-semibold" : "text-soft"}`}>
        {due ? <><T k="petRings" /> <bdi>{clock(due, Date.now(), lang)}</bdi></> /* eslint-disable-line react-hooks/purity */ : <T k={asked && /\d/.test(typed) ? "stuckPast" : "stuckNoTime"} />}</p>
      <button type="button" className="button-line self-start" onClick={save}><T k="stuckRemind" /></button>
    </div>
  );
}
