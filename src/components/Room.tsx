"use client";
import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Lang } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { LANGS, LANGUAGES } from "@/core/languages";
import { chain, earliest, prompt, type RoomView } from "@/core/room";
import { api, problemIn, transientFailure } from "./api";
import { useAttempt, useLoaded } from "./hooks";
import { HoldToSpeak } from "./HoldToSpeak";
import { DateLeaf } from "./Leaf";
import { LocaleFrame, useChoice } from "./Locale";
import { calendarDate } from "./messages";
import { Gathering, Portrait } from "./RoomDoor";
import { Icon } from "./icons";
import { PuppetPakku } from "./Mug";
import { Shell } from "./Shell";

/** English, because tongue.ts turns a date inside a sentence into the chosen language. */
const day = (iso: string) => calendarDate(iso, "en-IN");

/** The language someone already reads the site in, until they pick another one for the room. */
function useLanguage() {
  const [picked, pick] = useState<Lang | null>(null);
  const reads = useChoice();
  return [picked ?? (reads && LANGUAGES[reads].voice ? reads : "en-IN"), pick] as const;
}

function Language({ lang, pick }: { lang: Lang; pick: (l: Lang) => void }) {
  return <label>Your language<select className="field mt-1" value={lang} onChange={e => pick(e.target.value as Lang)}>
    {LANGS.filter(l => LANGUAGES[l].voice).map(l => <option key={l} value={l}>{LANGUAGES[l].own} · {LANGUAGES[l].name}</option>)}
  </select></label>;
}

// Bound the wait even if the connection drops midway through a response.
// Only the poller retries. Never replay a room creation or a participant’s reply.
async function roomRequest<T>(url: string, body?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), body === undefined ? 8000 : 30000);
  try {
    return await api<T>(url, body, "POST", controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export function Lobby() {
  const { data, problem: loading, load } = useLoaded<AppState>("/api/state");
  const [lang, pick] = useLanguage();
  const [goal, choose] = useState("");
  const { busy, problem, attempt } = useAttempt();
  const path = data && chain(data.tasks, goal);
  return <Shell workspace={null}><main className="sheet mx-auto grid w-full max-w-xl overflow-hidden lg:mt-4 lg:max-w-5xl lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
    <Gathering className="tall" />
    <div className="grid gap-5 p-5 sm:p-7">
    <h1 className="title">Panchayat</h1>
    <p>Get everyone in the same room. An AI helps interpret replies. You review the final dates before they reach your board.</p>
    <Language lang={lang} pick={pick} />
    <label>Work to settle<select className="field mt-1" value={goal} onChange={e => choose(e.target.value)}>
      <option value="">Sample kitchen · try alone or together</option>
      {data?.tasks.filter(t => chain(data.tasks, t.id)).map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
    </select></label>
    {path && <p>Invite {path.people.map(t => t.contactName).join(", ")}. Each join counts as today’s contact. Everyone sees the chain and replies.</p>}
    <button className="button" disabled={!data || !!busy} onClick={() => attempt("Opening…", async () => {
      const { token } = await roomRequest<{ token: string }>("/api/room", { lang, goal: goal || null });
      location.assign("/room/" + token);
    })}>{busy || "Sabko bulao"}</button>
    {loading && <button className="link" onClick={() => void load()}>Try again</button>}
    {(loading || problem) && <p role="alert">{loading || problem}</p>}
    </div>
  </main></Shell>;
}

function Words({ url, line, text, translate, voice }: { url: string; line: number; text: string; translate: boolean; voice: boolean }) {
  const [translation, show] = useState("");
  const [audio, play] = useState("");
  const { busy, problem, attempt } = useAttempt();
  useEffect(() => {
    if (!translate) return;
    let active = true;
    api<{ text: string; warnings: string[] }>(url, { action: "translate", line }).then(t => {
      if (active) show([t.text, ...t.warnings].join(" "));
    }, () => { if (active) show("Translation unavailable. Check the original."); });
    return () => { active = false; };
  }, [translate, line, url]);
  return <div className="grid min-w-0 gap-1 break-words">
    <p translate="no" dir="auto">{text}</p>
    {translation && <p translate="no" dir="auto" className="font-semibold">{translation}</p>}
    {voice && (audio ? <audio className="w-full min-w-0" controls autoPlay src={audio} /> :
      <button className="link min-h-10 justify-self-start text-sm" disabled={!!busy}
        onClick={() => attempt("Preparing…", async () => play((await api<{ url: string }>(url, { action: "listen", line })).url))}>{busy || "Listen"}</button>)}
    {problem && <p role="alert">{problem}</p>}
  </div>;
}

export function Room({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const url = "/api/room/" + token;
  const [r, set] = useState<RoomView | null>(null);
  const [lang, pick] = useLanguage();
  const [text, type] = useState("");
  const [due, date] = useState("");
  const [retry, restart] = useState(0);
  const [error, warn] = useState("");
  const [copied, mark] = useState(-1);
  const [big, expand] = useState(false);
  const { busy, problem, attempt, setProblem } = useAttempt();
  const acts = useRef(0); // goes up when you do something and again when it's done, so it's odd in between
  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;
    async function poll() {
      const before = acts.current;
      try {
        const next = await roomRequest<RoomView>(url);
        if (!active) return;
        set(old => old && old.version >= next.version ? old : next);
        failures = 0;
        warn("");
        if (["confirmed", "stopped"].includes(next.phase)) return;
      } catch (e) {
        // While you join, the seat is yours before this browser can show it, so a check sent then is refused. The next one isn't.
        if (active && before % 2 === 0 && before === acts.current) {
          warn(problemIn(e));
          if (!transientFailure(e)) {
            set(null);
            return;
          }
          failures++;
        }
      }
      if (active) timer = setTimeout(poll, 1000 * 2 ** Math.min(failures, 3));
    }
    void poll();
    return () => { active = false; clearTimeout(timer); };
  }, [url, retry]);
  const recovery = error && <div role="alert">
    <p>{error}</p>
    <button className="link" onClick={() => { warn(""); restart(n => n + 1); }}>Try again</button>
  </div>;
  if (!r) return <main className="mx-auto p-6">{recovery || <p role="status">Opening Panchayat…</p>}</main>;
  const mine = r.me ? r.seats[r.me] : r.seats[0];
  const joined = !!mine?.joined;
  const current = r.seats[r.turn];
  const review = r.phase === "review" || r.phase === "confirmed";
  const closed = r.phase === "stopped" || r.phase === "confirmed";
  const send = (action: string) => attempt("Updating…", async () => {
    acts.current++;
    try {
      await roomRequest(url, { action, version: r.version, cursor: r.lines.length, lang, text: action === "say" ? text : undefined,
        due: action === "say" && r.phase === "date" ? due : undefined });
      const next = await roomRequest<RoomView>(url);
      set(old => old && old.version > next.version ? old : next);
      type(""); date("");
    } finally { acts.current++; }
  });
  const voice = !big && !r.fake;
  return <LocaleFrame saved={mine?.lang ?? lang}><main className={`mx-auto grid w-full gap-4 px-4 py-6 ${big ? "max-w-6xl text-2xl" : "max-w-2xl"}`}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="headline flex items-center gap-3 text-4xl"><PuppetPakku mood={review ? "-up" : ""} word="kab?" className={big ? "w-24!" : "w-16!"} /><span className="pt-1.5">Panchayat</span></h1>
      {joined && !r.me && <button className="link" onClick={() => expand(!big)}>{big ? "Host controls" : "Big screen"}</button>}
    </header>
    {recovery}
    <p className="text-sm">AI-assisted · {r.fake ? "Sample speech and translation" : "Sarvam"} · {r.demo ? "Sample kitchen · no board changes" : "Private room"} · {day(r.today)}</p>
    {closed && r.phase === "stopped" ? <p role="status">Room closed. A participant opted out.</p> : !joined ? <>
      <h2 className="text-xl font-bold">Join as {r.seats[0].name} · {r.seats[0].job}</h2>
      <Language lang={lang} pick={pick} />
      <p>Everyone in this room can read and hear your replies. Sarvam processes speech and translations in live mode. {r.demo ? "" : "Joining counts as today’s contact."}</p>
      <button className="button" disabled={!!busy} onClick={() => send("join")}>Join room</button>
    </> : <>
      <ol className={`council ${big ? "big" : ""}`}>
        {r.seats.map((seat, i) => <li key={i} aria-current={!review && i === r.turn ? "step" : undefined}
          className="seat">
          <Portrait seat={i} name={seat.name} job={seat.job} />
          <strong>{seat.name}</strong> {seat.sample ? "· Sample AI" : i === r.me ? "· You" : seat.joined ? "· Here" : "· Invited"}
          {i > 0 && <p>{seat.job}</p>}
        </li>)}
      </ol>
      {!big && !r.me && !closed && r.links.some(Boolean) && <details open>
        <summary className="cursor-pointer font-bold">Private links · expire after one hour</summary>
        <p className="text-sm">Send each link only to the person named. Joining locks it to their browser.</p>
        {r.links.map((link, i) => link && <div key={i} className="mt-2"><label className="block">{r.seats[i].name} invite
          <input readOnly className="field mt-1" value={location.origin + link} onFocus={e => e.target.select()} />
        </label>
        <button className="link min-h-11" onClick={() => attempt("Copying…", async () => {
          await navigator.clipboard.writeText(location.origin + link);
          mark(i);
        })}>{copied === i ? "Copied" : "Copy invite"}</button></div>)}
      </details>}
      <div className={review ? `patra ${big ? "big" : ""}` : "contents"}>
      {review && <h2 className="title text-center">Pakka Patra</h2>}
      <ol className="grid gap-3">
        {r.lines.map((line, i) => <li key={i} className="spoken">
          <Portrait seat={line.seat} name={r.seats[line.seat].name} job={r.seats[line.seat].job} className="w-14!" />
          <div className="min-w-0 flex-1"><strong>{r.seats[line.seat].name} {r.seats[line.seat].sample && "· Sample"} {line.due && "· " + day(line.due)}</strong>
          <Words url={url} text={line.text} line={i} translate={mine.lang !== line.lang} voice={voice} /></div>
          {review && line.due && <DateLeaf date={line.due} className="self-center" />}
        </li>)}
      </ol>
      {r.phase === "confirmed" && <span aria-hidden className="seal"><Icon name="check" size={34} /></span>}
      </div>
      {!review && <section className="sheet grid gap-3 border-2 border-thread p-4 sm:p-5">
        <h2 aria-live="polite" className="text-xl font-bold">{current.name}’s turn</h2>
        <Words key={prompt(r)} url={url} text={prompt(r)} line={-1} translate={mine.lang !== "en-IN"} voice={voice} />
        {!big && r.demo && !r.me && r.turn > 0 && (!current.joined || current.sample) &&
          <button className="button-line" disabled={!!busy} onClick={() => send("sample")}>Play sample {current.name}</button>}
        {!big && r.turn === r.me && <>
          <p className="text-sm">Speaking sends audio to Sarvam in live mode. Check the transcript before sending.</p>
          <HoldToSpeak maxSeconds={25} disabled={!!busy} onProblem={setProblem} onSound={audio => attempt("Listening…", async () => {
            const form = new FormData();
            form.set("audio", audio); form.set("consent", "yes");
            type((await api<{ text: string }>(url, form)).text);
          })} />
          <label>Your reply<textarea className="field" dir="auto" maxLength={400} value={text} onChange={e => type(e.target.value)} /></label>
          {r.phase === "date" && <label>Confirm your day<input type="date" className="field" min={earliest(r)} value={due} onChange={e => date(e.target.value)} /></label>}
          <button className="button" disabled={!!busy || !text.trim() || (r.phase === "date" && due < earliest(r))} onClick={() => send("say")}>Send reply</button>
        </>}
      </section>}
      {!big && review && (!closed ? !r.me ?
        <button className="button" disabled={!!busy} onClick={() => send("confirm")}>{r.demo ? "Confirm sample" : "Confirm and save dates"}</button> :
        <p>Waiting for host approval.</p> : <p role="status">{r.demo ? "Sample confirmed. No board changes." : "Confirmed. Dates saved."}</p>)}
      {!big && !r.me && <Link className="link" href="/board">Back to board</Link>}
    </>}
    {!!r.me && r.phase !== "stopped" && <button className="link justify-self-start" disabled={!!busy} onClick={() => send("stop")}>Don’t contact me again</button>}
    {busy && <p role="status">{busy}</p>}{problem && <p role="alert">{problem}</p>}
  </main></LocaleFrame>;
}
