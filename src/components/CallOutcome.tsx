"use client";
import { useId, useState, type SubmitEvent } from "react";
import type { AppState, CallResult, LinkProposal, Task } from "@/contracts/types";
import { api, problemIn } from "./api";
import { DateLeaf } from "./Leaf";
import { blamesBack, corrected, firstGuess, lastDay, MEANINGS, peopleYouKnow, whatChanged, type Meaning } from "./outcomes";
import { Label, useWords } from "./Locale";
import { who } from "./words";

interface Props {
  task: Task; // as it was before the call
  result: CallResult;
  /** The board changed. */
  onState: (state: AppState) => void;
  /** You corrected what they meant, so there is a new result to show. */
  onResult: (result: CallResult) => void;
  onClose: () => void;
  /** Said instead of the usual sentence about what happens. */
  line?: string;
}

/** What they said, in their words, and what happens because of it. */
export function CallOutcome({ task, result, onState, onResult, onClose, line }: Props) {
  const { review } = useWords();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const { understanding: u, outcome, proposal, state } = result;
  const due = state.tasks.find((t) => t.id === task.id)?.due;

  async function attempt(work: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    try { await work(); } catch (err) { setProblem(problemIn(err)); setBusy(false); }
  }
  const change = (path: string, body: unknown) => attempt(async () => { onState(await api(path, body)); onClose(); });
  const done = (yes: boolean) => change(`/api/tasks/${task.id}/done`, { done: yes });
  const link = (p: LinkProposal) => change("/api/tasks/link", p);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-5">
        {outcome === "save_new_date" && due && <DateLeaf date={due} className="origin-top motion-safe:animate-settle" />}
        <div className="min-w-0 flex-1">
          <div className="sheet torn px-4 pt-5 pb-3.5">
            {u.quote ? <blockquote dir="auto" className="text-xl leading-snug font-bold">“{u.quote}”</blockquote>
              : <p className="text-xl font-bold">{review.silent}</p>}
          </div>
          <p className="mt-3.5">{line ?? whatChanged(result, task).line}</p>
        </div>
      </div>

      {outcome === "check_with_you"
        ? <Check task={task} result={result} busy={busy}
            save={(fixed) => attempt(async () => onResult(await api<CallResult>(`/api/calls/${result.callId}/confirm`, fixed)))} />
        : proposal ? <Approve task={task} state={state} proposal={proposal} busy={busy} link={link} onClose={onClose} />
        : outcome === "confirm_with_you" ? (
          <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
            <button className="button-line" disabled={busy} onClick={() => done(false)}><Label name="pending" /></button>
            <button className="button" disabled={busy} onClick={() => done(true)}><Label name="done" /></button>
          </div>
        ) : <button className="button" onClick={onClose}>{review.back}</button>}
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </div>
  );
}

const label = "text-sm font-semibold";
const field = "field mt-1 font-normal";

/** Nobody new is called, and nothing lands on you, until you say yes. */
function Approve({ task, state, proposal, busy, link, onClose }: {
  task: Task; state: AppState; proposal: LinkProposal; busy: boolean; link: (p: LinkProposal) => void; onClose: () => void;
}) {
  const { review } = useWords();
  const id = useId();
  const [name, setName] = useState(proposal.contactName ?? "");
  // Work that is already on the board. Linking to it means nobody new gets called.
  const [known, setKnown] = useState(() => blamesBack(state, task, proposal.contactName) ?? null);
  const others = peopleYouKnow(state, task);
  const you = proposal.owner === "you";
  function submit(e: SubmitEvent) {
    e.preventDefault();
    link({ ...proposal, contactName: you ? null : name.trim(), title: known?.title ?? proposal.title });
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {/* No red here. The board says "Asli kal: aap", and that should be the first time you see it. */}
      {you ? <p className="text-lg leading-snug font-bold">{proposal.question ?? proposal.title}</p> : (
        <label className={label} htmlFor={id}>{review.ask}
          <input dir="auto" id={id} required maxLength={60} value={name} onChange={(e) => { setName(e.target.value); setKnown(null); }} placeholder="Electrician" className={field} />
        </label>
      )}
      {!you && others.length > 0 && (
        <fieldset className="-mt-1 flex flex-col gap-2">
          <legend className="mb-1.5 text-sm text-soft">{review.existing}</legend>
          {others.map((t) => (
            <button key={t.id} type="button" aria-pressed={known?.id === t.id} disabled={busy}
              className={`button-line justify-start text-start ${known?.id === t.id ? "border-foreground! bg-paper-2!" : ""}`}
              onClick={() => { setName(t.contactName!); setKnown(t); }}>{t.contactName}, for {t.title}</button>
          ))}
        </fieldset>
      )}
      <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
        <button type="button" className="button-line" disabled={busy} onClick={onClose}>{you ? review.no : review.later}</button>
        <button className="button" disabled={busy || (!you && !name.trim())}>
          {you ? review.me : known ? `Yes, it’s ${who(known.contactName)}` : `Yes, ask ${who(name.trim() || null)}`}
        </button>
      </div>
    </form>
  );
}

/** "Is this right?" We guessed, and you know better. */
function Check({ task, result, busy, save }: {
  task: Task; result: CallResult; busy: boolean; save: (fixed: CallResult["understanding"]) => void;
}) {
  const { understanding, state: { today } } = result;
  const [c, setC] = useState(() => firstGuess(understanding, today));
  const { review, lang } = useWords();
  const id = useId();
  const edit = (change: Partial<typeof c>) => setC((before) => ({ ...before, ...change }));
  function submit(e: SubmitEvent) {
    e.preventDefault();
    save(corrected(understanding, c, today));
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <fieldset className="flex flex-col">
        <legend className={`${label} mb-1`}>{lang === "en-IN" ? `What did ${who(task.contactName)} mean?` : <>{review.meaning} <bdi>{who(task.contactName)}</bdi></>}</legend>
        {(Object.keys(MEANINGS) as Meaning[]).map((m) => (
          <label key={m} className="flex cursor-pointer items-center gap-3 border-b border-line py-2.5 last:border-0">
            <input type="radio" name={`${id}-meaning`} checked={c.meaning === m} onChange={() => edit({ meaning: m })} className="check" />
            <span className="pt-1">{review[m]}{lang !== "en-IN" && <small className="block text-soft" lang="en" dir="ltr">{MEANINGS[m]}</small>}</span>
          </label>
        ))}
      </fieldset>
      {c.meaning === "firm" && (
        <label className={label} htmlFor={`${id}-due`}>{review.day}
          <input dir="auto" id={`${id}-due`} type="date" required min={today} max={lastDay(today)} value={c.due} onChange={(e) => edit({ due: e.target.value })} className={field} />
        </label>
      )}
      {c.meaning === "worker" && (
        <>
          <label className={label} htmlFor={`${id}-title`}>{review.first}
            <input dir="auto" id={`${id}-title`} required maxLength={80} value={c.title} onChange={(e) => edit({ title: e.target.value })} placeholder="Wiring" className={field} />
          </label>
          <label className={label} htmlFor={`${id}-name`}>{review.person}
            <input dir="auto" id={`${id}-name`} required maxLength={60} value={c.name} onChange={(e) => edit({ name: e.target.value })} placeholder="Electrician" className={field} />
          </label>
        </>
      )}
      {c.meaning === "you" && (
        <label className={label} htmlFor={`${id}-question`}>{review.need}
          <input dir="auto" id={`${id}-question`} required maxLength={300} value={c.question} onChange={(e) => edit({ question: e.target.value })} placeholder="Switch kahan lagane hain?" className={field} />
        </label>
      )}
      <button className="button" disabled={busy}>{review.correct}</button>
    </form>
  );
}
