"use client";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import type { AppState, CallResult, Task } from "@/contracts/types";
import type { Replies, ReplyLink } from "@/core/reply-types";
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
  if (!replies.waiting.length && !looking) return null;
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
            </div>
            <button className="button" onClick={() => setLooking(r)}><T k="replyCheck" /></button>
          </li>
        ))}
      </ul>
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

/** Contacting someone needs your yes first. Then you send the message yourself, from any app. */
export function LinkDialog({ task, today, again, initial, onClose }: { initial?: string; today: string; task: Task; again: boolean; onClose: () => void }) {
  const [link, setLink] = useState<ReplyLink | null>(null);
  const [proposed, propose] = useState(initial ?? "");
  const [copied, setCopied] = useState(false);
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
            <p dir="auto" className="sheet torn px-4 pt-5 pb-3.5 break-words">{link.message}</p>
            <details className="text-sm">
              <summary className="link cursor-pointer"><T k="replyScan" /></summary>
              <QRCodeSVG className="mx-auto my-2 max-w-full" value={link.url} size={208} marginSize={4} title={t("replyScan")} />
              <T k="replyPrivate" />
            </details>
            <a className="button" target="_blank" rel="noreferrer" href={`https://wa.me/?text=${encodeURIComponent(link.message)}`}><Icon name="share" /><T k="replyWhatsApp" /></a>
            <button className="button-line" onClick={() => void navigator.clipboard.writeText(link.message).then(() => setCopied(true), () => {})}>
              <Icon name={copied ? "check" : "copy"} /><T k={copied ? "replyCopied" : "replyCopy"} /></button>
            <p className="text-sm text-soft"><T k="replyAfter" /></p>
          </>
        )}
        <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
      </div>
    </Dialog>
  );
}
