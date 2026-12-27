"use client";
import { QRCodeSVG } from "qrcode.react";
import { useState, type SubmitEvent } from "react";
import type { AppState, CallResult, Task } from "@/contracts/types";
import type { Need, Replies, ReplyLink } from "@/core/reply-types";
import { canAddLines, withLines, type Soon } from "@/core/reply-words";
import { addDays } from "@/core/dates";
import { LANGUAGES } from "@/core/languages";
import type { Lang } from "@/contracts/extras";
import { htmlLanguage } from "./messages";
import { api } from "./api";
import { CallOutcome } from "./CallOutcome";
import { Dialog } from "./Dialog";
import { useAttempt } from "./hooks";
import { Icon } from "./icons";
import { T, useWords } from "./Locale";
import { who } from "./words";

/** A reading aid only. CallOutcome always receives the unchanged result. */
function ReadReply({ text, from, to }: { text: string; from: Lang; to: Lang }) {
  const { msg } = useWords();
  const { busy, problem, attempt } = useAttempt();
  const [reading, show] = useState<{ text: string; warnings: string[]; sample: boolean } | null>(null);
  return <div className="mt-1 text-sm">
    {reading ? <>
      <p className="font-semibold">{reading.sample && `${msg.sample} · `}{msg.translation}</p>
      <p dir="auto" lang={htmlLanguage(to)}>{reading.text}</p>
      {reading.warnings.length > 0 && <p>{msg.review} · {reading.warnings.join(" ")}</p>}
    </> : <button type="button" className="link min-h-11" disabled={!!busy}
      onClick={() => void attempt("…", async () => show(await api("/api/language", { text, from, to })))}>
      {busy || `${msg.translation} · ${LANGUAGES[to].own}`}
    </button>}
    {problem && <p role="alert">{problem}</p>}
  </div>;
}

/** Answers that came in on your links. Nothing on the board has changed yet. */
export function Answered({ replies, onState, onDone }: { replies: Replies; onState: (s: AppState) => void; onDone: () => void }) {
  const [looking, setLooking] = useState<{ task: Task; result: CallResult } | null>(null);
  const { t, lang } = useWords();
  const close = () => { setLooking(null); onDone(); };
  if (!replies.waiting.length && !replies.needs.length && !looking) return null;
  return (
    <section aria-labelledby="answered">
      <h2 id="answered" className="headline text-2xl"><T k="replyIn" /></h2>
      <ul className="mt-2 flex flex-col gap-3">
        {replies.waiting.map((r) => (
          <li key={r.result.callId} className="sheet flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div className="min-w-0">
              <p className="font-bold"><bdi>{who(r.task.contactName)}</bdi> · <bdi>{r.task.title}</bdi></p>
              <p dir="auto" lang={r.language ? htmlLanguage(r.language) : undefined}>“{r.result.understanding.quote}”</p>
              {r.language && r.language !== lang && r.result.understanding.quote &&
                <ReadReply key={lang} text={r.result.understanding.quote} from={r.language} to={lang} />}
              {r.need && <NeedLine need={r.need} />}
            </div>
            <button className="button" onClick={() => setLooking(r)}><T k="replyCheck" /></button>
          </li>
        ))}
      </ul>
      {replies.needs.length > 0 && <ul className="mt-3 flex flex-col gap-3">{replies.needs.map((n) => <StillNeeds key={n.callId} need={n} onState={onState} onDone={onDone} />)}</ul>}
      {looking && (
        <Dialog title={looking.task.title} onClose={close}>
          <CallOutcome task={looking.task} result={looking.result} onState={onState} onClose={close}
            {...(looking.result.outcome === "check_with_you" && { line: t("replyUnchanged") })}
            onResult={(result) => { onState(result.state); setLooking({ task: looking.task, result }); }} />
        </Dialog>
      )}
    </section>
  );
}

const NEED_COPY = { you: "needYou", other: "needOther", goods: "needGoods" } as const;
const NeedLine = ({ need }: { need: Need }) => (
  <p className="mt-1 flex flex-wrap gap-x-1.5"><strong><T k={NEED_COPY[need.needs]} /></strong>{need.note && <bdi>“{need.note}”</bdi>}</p>
);

/** They gave a day, but something may be in the way. You decide if it goes on the board. */
function StillNeeds({ need, onState, onDone }: { need: Replies["needs"][number]; onState: (s: AppState) => void; onDone: () => void }) {
  const { t } = useWords();
  const { busy, problem, attempt } = useAttempt();
  const [adding, setAdding] = useState(false);
  const [question, setQuestion] = useState(need.note ?? "");
  const [title, setTitle] = useState((need.note ?? "").slice(0, 80));
  const [name, setName] = useState("");
  const settle = () => api("/api/replies", { settled: need.callId });
  const mine = need.needs === "you";
  function add(e: SubmitEvent) {
    e.preventDefault();
    void attempt("…", async () => {
      onState(await api<AppState>("/api/tasks/link", mine
        ? { forTaskId: need.task.id, title: "Your answer", owner: "you", contactName: null, question: question.trim() }
        : { forTaskId: need.task.id, title: title.trim(), owner: "contact", contactName: name.trim(), question: null }));
      await settle().catch(() => {}); // it's on the board now, which hides this too
      setAdding(false);
      onDone();
    });
  }
  return (
    <li className="sheet flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0">
        <p className="font-bold"><bdi>{who(need.task.contactName)}</bdi> · <bdi>{need.task.title}</bdi></p>
        <p><T k="needTitle" /></p>
        <NeedLine need={need} />
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button className="button-line" disabled={!!busy} onClick={() => void attempt("…", async () => { await settle(); onDone(); })}><T k="needFine" /></button>
        {need.needs !== "goods" && <button className="button" disabled={!!busy} onClick={() => setAdding(true)}><T k="needAdd" /></button>}
      </div>
      <p role="alert" className="w-full text-sm font-semibold empty:hidden">{!adding && problem}</p>
      {adding && (
        <Dialog title={need.task.title} onClose={() => setAdding(false)}>
          <form onSubmit={add} className="flex flex-col gap-4">
            <p><T k="needNothingYet" /></p>
            {mine ? <label className="text-sm font-semibold"><T k="needQuestion" />
              <input dir="auto" required maxLength={300} value={question} onChange={(e) => setQuestion(e.target.value)} className="field mt-1 font-normal" /></label> : <>
              <label className="text-sm font-semibold"><T k="needWork" />
                <input dir="auto" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Wiring" className="field mt-1 font-normal" /></label>
              <label className="text-sm font-semibold"><T k="needWho" />
                <input dir="auto" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Electrician" className="field mt-1 font-normal" /></label>
            </>}
            <button className="button" disabled={!!busy || !(mine ? question.trim() : title.trim() && name.trim())}>{t("needAdd")}</button>
            <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
          </form>
        </Dialog>
      )}
    </li>
  );
}

const SOON: [Soon, "soonToday" | "soonTomorrow" | "soonAny"][] = [["today", "soonToday"], ["tomorrow", "soonTomorrow"], ["whenever", "soonAny"]];

/** Your message, ready to send yourself. */
export function ShareMessage({ message }: { message: string }) {
  const [copied, setCopied] = useState("");
  return <>
    <a className="button" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(message)}`}><Icon name="share" /><T k="replyWhatsApp" /></a>
    <button className="button-line" onClick={() => void navigator.clipboard.writeText(message).then(() => setCopied(message), () => {})}>
      <Icon name={copied === message ? "check" : "copy"} /><T k={copied === message ? "replyCopied" : "replyCopy"} /></button>
  </>;
}

/** Contacting someone needs your yes first. Then you send the message yourself, from any app. */
export function LinkDialog({ task, today, again, initial, onClose }: { initial?: string; today: string; task: Task; again: boolean; onClose: () => void }) {
  const [link, setLink] = useState<ReplyLink | null>(null);
  const [proposed, propose] = useState(initial ?? "");
  const [soon, setSoon] = useState<Soon | null>(null);
  const [next, sayNext] = useState(false); // off until you choose it: their page never shows other work
  const message = link ? withLines(link.message, link.language, { next: next ? link.next : null, soon }) : "";
  const { busy, problem, attempt } = useAttempt();
  const { t } = useWords();
  return (
    <Dialog title={`${t("replyLink")}: ${task.contactName ?? ""}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {!link ? (
          <>
            <p><T k={again ? "replyAgain" : "replyAsk"} /></p>
            {!again && <label className="text-sm">Suggest a finish date (optional)
              <input className="field mt-1 w-full" type="date" min={today} max={addDays(today, 60)}
                value={proposed} disabled={!!busy} onChange={e => propose(e.target.value)} />
              <span className="text-soft">They can agree or pick another date. You review their reply before the board changes.</span>
            </label>}
            <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
              <button className="button-line" onClick={onClose}><T k="replyNotNow" /></button>
              <button className="button" disabled={!!busy}
                onClick={() => void attempt("…", async () => setLink(await api<ReplyLink>("/api/replies", { taskId: task.id, proposed: proposed || undefined })))}><T k="replyMake" /></button>
            </div>
          </>
        ) : (
          <>
            <p dir="auto" className="sheet torn px-4 pt-5 pb-3.5 break-words whitespace-pre-line">{message}</p>
            {canAddLines(link.language) && <div className="flex flex-col gap-2">
              <fieldset>
                <legend className="text-sm font-semibold"><T k="soonAsk" /></legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {SOON.map(([is, k]) => <button key={is} type="button" aria-pressed={soon === is} onClick={() => setSoon(soon === is ? null : is)}
                    className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-4 pt-1 text-sm font-semibold ${soon === is ? "border-foreground bg-foreground text-on-ink" : "border-line hover:border-foreground"}`}><T k={k} /></button>)}
                </div>
              </fieldset>
              {link.next && <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" className="check" checked={next} onChange={(e) => sayNext(e.target.checked)} />
                <span><T k="nextSay" /> <bdi>“{link.next}”</bdi></span></label>}
            </div>}
            <details className="text-sm">
              <summary className="link cursor-pointer"><T k="replyScan" /></summary>
              <QRCodeSVG className="mx-auto my-2 max-w-full" value={link.url} size={208} marginSize={4} title={t("replyScan")} />
              <T k="replyPrivate" />
            </details>
            <ShareMessage message={message} />
            <p className="text-sm text-soft"><T k="replyAfter" /></p>
          </>
        )}
        <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
      </div>
    </Dialog>
  );
}
