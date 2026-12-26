"use client";
import { useEffect, useState } from "react";
import type { Artifact, EvidenceRef, TaskEvent, Workspace } from "@/contracts/extras";
import type { AppState, Task } from "@/contracts/types";
import { LANGUAGES } from "@/core/languages";
import { saidBy } from "@/core/said";
import { riskOf } from "@/core/risk";
import { api, problemIn } from "./api";
import { Dialog } from "./Dialog";
import { Handover } from "./Handover";
import { useAttempt } from "./hooks";
import { Icon } from "./icons";
import { Player } from "./Player";
import { htmlLanguage, calendarDate } from "./messages";
import { LangPicker } from "./LangPicker";
import { useWords } from "./Locale";
import { longDate, who } from "./words";

const LEVEL = { overdue: "Past its day", high: "Needs a look now", attention: "Keep an eye on it", none: "No problem that we can see" };
const WHO = { you: "You", them: "They", app: "Kal Pakka" };

interface Props {
  state: AppState; task: Task; workspace: Workspace;
  onWorkspace: (w: Workspace) => void; onClose: () => void;
}

/** Everything about one task: what looks wrong, what was really said, and what you can pass on. */
export function TaskDialog({ state, task, workspace, onWorkspace, onClose }: Props) {
  const [events, setEvents] = useState<TaskEvent[] | null>(null);
  const [problem, setProblem] = useState("");
  const { attempt, busy, problem: failed } = useAttempt();
  useEffect(() => {
    api<TaskEvent[]>(`/api/tasks/${task.id}/history`).then(setEvents, (err) => setProblem(problemIn(err)));
  }, [task.id]);

  const photo = useAttempt();

  const risk = riskOf(state.tasks, state.promises, task.id, state.today);
  const contact = workspace.contacts.find((c) => c.id === task.contactId);
  const next = workspace.contacts.find((c) => c.id === state.tasks.find((t) => t.blockedBy === task.id)?.contactId);
  const { words, lang, review } = useWords();
  const canShare = task.owner === "you" && task.answer;
  return (
    <Dialog title={task.title} onClose={onClose}>
      <div className="flex flex-col gap-8">
        {task.status === "open" && (
          <section aria-label="How it looks">
            <p className="text-lg font-bold">{lang === "en-IN" ? LEVEL[risk.level] : review[risk.level]}</p>
            <ul>{risk.reasons.map((r) => <li key={r.code} className="text-soft">{r.line}</li>)}</ul>
          </section>
        )}
        {canShare && (
          <section aria-labelledby="pass">
            <h3 id="pass" lang={htmlLanguage(lang)} className="headline mb-3 text-2xl">{words.passOn}</h3>
            <Handover task={task} lang={next?.lang ?? "hi-IN"} workspace={workspace} />
          </section>
        )}
        {contact && !contact.doNotCall && task.status === "open" && (
          <section>
            <LangPicker label={`${contact.name} speaks`} value={contact.lang} disabled={!!busy}
              onPick={(lang) => void attempt("Saving…", async () => onWorkspace(await api("/api/workspace", { contactId: contact.id, lang })))} />
            <p className="mt-1 text-sm text-soft">We’ll open the next call with {who(contact.name)} in {LANGUAGES[contact.lang].name}.
              {contact.lang !== "hi-IN" && " Please check the words and date before accepting."}</p>
            <p role="alert" className="text-sm font-semibold empty:hidden">{failed}</p>
          </section>
        )}
        <section aria-labelledby="past">
          <h3 id="past" className="headline mb-3 text-2xl">{review.history}</h3>
          {!events && !problem && <p role="status" className="text-soft">{review.opening}</p>}
          {events?.length === 0 && <p className="text-soft">{review.empty}</p>}
          <ol className="flex flex-col">
            {events?.map((e) => <Event key={lang + e.id} e={e} state={state} workspace={workspace} />)}
          </ol>
          <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
          <label className="button-line mt-5 has-focus-visible:outline-3"><Icon name="photo" />{review.photo}
            <input type="file" accept="image/png,image/jpeg" className="sr-only" disabled={!!photo.busy} onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              const form = new FormData();
              form.set("file", file);
              void photo.attempt("Adding…", async () => setEvents(await api<TaskEvent[]>(`/api/tasks/${task.id}/photo`, form)));
            }} />
          </label>
          <p className="mt-2 text-sm text-soft">{review.privacy}</p>
          <p role="alert" className="text-sm font-semibold empty:hidden">{photo.problem}</p>
        </section>
        {task.due && task.status === "open" && (
          <p className="border-t border-line pt-4"><a className="link inline-flex items-center gap-2 font-semibold" href={`/api/tasks/${task.id}/calendar`}><Icon name="calendar" /><span className="pt-1">Put {longDate(task.due)} in my calendar</span></a>
            <span className="block text-sm text-soft">{review.calendar}</span></p>
        )}
      </div>
    </Dialog>
  );
}

function Event({ e, state, workspace }: { e: TaskEvent; state: AppState; workspace: Workspace }) {
  const { busy, problem, attempt } = useAttempt();
  const [reading, setReading] = useState<{ text: string; sample: boolean; warnings: string[] } | null>(null);
  const [clip, setClip] = useState<Artifact | null>(null);
  const { lang: to, review, msg } = useWords();
  const real = e.at && new Intl.DateTimeFormat(htmlLanguage(to), { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(e.at));
  return (
    <li className="relative ps-7 pb-6 last:pb-0 not-last:before:absolute not-last:before:start-[5px] not-last:before:top-4 not-last:before:-bottom-1 not-last:before:w-[2.5px] not-last:before:bg-thread">
      <span aria-hidden className={`absolute start-0 top-1.5 size-3 rounded-full border-[2.5px] ${e.quote ? "border-foreground bg-foreground" : "border-soft bg-background"}`} />
      <p className="text-sm text-soft">{calendarDate(e.storyDay, to)}{state.kind === "story" && " in the story"}{real && `, saved ${real} IST`}</p>
      {e.quote && <blockquote dir="auto" lang={e.language ? htmlLanguage(e.language) : undefined} className="sheet mt-1.5 px-4 pt-3.5 pb-2.5 text-lg leading-snug font-bold">“{e.quote}”</blockquote>}
      {e.quote && <p className="mt-1.5 text-sm text-soft">{to === "en-IN" ? `${WHO[saidBy(e)]} said this, word for word.` : `${msg.original} · ${({ you: review.owner, them: review.contact, app: WHO.app })[saidBy(e)]}`}</p>}
      {e.detail && <p className="mt-0.5">{e.detail}</p>}
      {reading && <p dir="auto" lang={htmlLanguage(to)} className="mt-2 border-s-[3px] border-thread ps-3">{reading.text}
        <span className="block text-sm text-soft">{reading.sample ? "Sample: this isn’t a real translation." : "Translated, only to help you read."} {reading.warnings.join(" ")}</span></p>}
      {clip && <div className="mt-2"><Player src={clip.url} label={review.hear} /></div>}
      {e.evidence.map((x) => <Proof key={x.id} x={x} />)}
      {e.quote && (
        <div className="flex flex-wrap items-center gap-x-5 text-sm">
          {!reading && workspace.features.translate.state !== "off" && (
            <button className="link py-2" disabled={!!busy} onClick={() => void attempt("Translating…", async () =>
              setReading(await api("/api/language", { text: e.quote, from: e.language, to })))}>{to === "en-IN" ? `Read it in ${LANGUAGES[to].name}` : `${msg.translation} · ${LANGUAGES[to].own}`}</button>
          )}
          {e.callId && !clip && workspace.features.clip.state === "live" && (
            <button className="link py-2" disabled={!!busy} onClick={() => void attempt("Finding the moment…", async () =>
              setClip(await api<Artifact>(`/api/calls/${e.callId}/clip`, {})))}>{review.hear}</button>
          )}
          <span role="status">{busy}</span>
        </div>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </li>
  );
}

const time = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
/** Where the words came from. */
export function Proof({ x }: { x: EvidenceRef }) {
  const place = x.page !== null ? `Page ${x.page}` : x.startMs !== null ? `${x.speaker ?? "Someone"}, at ${time(x.startMs)}` : null;
  if (x.quote === "") return <p className="text-sm"><a className="link inline-flex items-center gap-1.5 py-2" target="_blank" rel="noreferrer" href={`/api/intake/sources/${x.sourceId}`}><Icon name="photo" size={17} className="-mt-1" />Open the photo</a></p>;
  if (!place) return null;
  const at = x.page !== null ? `#page=${x.page}` : `#t=${Math.floor((x.startMs ?? 0) / 1000)}`;
  return (
    <p className="text-sm"><a className="link inline-block py-1.5" target="_blank" rel="noreferrer" href={`/api/intake/sources/${x.sourceId}${at}`}>{place}</a>
      {!x.exact && <span className="text-soft"> (read from a form, so compare it)</span>}</p>
  );
}
