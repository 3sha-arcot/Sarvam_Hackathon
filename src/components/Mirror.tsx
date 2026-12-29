"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import type { AppState, Task } from "@/contracts/types";
import { CONSENT, CONSENT_SECONDS, SAMPLE_TOPIC, withDigits, type Beat } from "@/core/mirror";
import type { Voiced } from "@/voice/mirror";
import { api, openBoard, problemIn } from "./api";
import { HoldToSpeak } from "./HoldToSpeak";
import { Icon } from "./icons";
import { Leaf } from "./Leaf";
import { remindToAnswer } from "./pet/store";
import { clock, readWhen } from "./pet/when";
import { triedFor } from "./stuck-store";

interface Info { on: boolean; sample: boolean }
/** Your voice for this call. It is only ever in this tab's memory. */
interface Clip { wav: Blob; token: string }
interface Line { mine: boolean; text: string }
interface Opened { line: string; audio: Voiced | null }
interface Said extends Opened { heard: string; beat: Beat; asks: number; told: boolean; over: boolean }
interface End { beat: Beat; asks: number; heard: string }
type Stage = "start" | "ringing" | "call";

function send<T>(clip: Clip | null, task: Task | null, fields: Record<string, string | Blob>) {
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...fields, ...(task && { taskId: task.id }) })) form.set(name, value);
  if (clip && fields.step !== "consent") { form.set("ref", clip.wav); form.set("token", clip.token); }
  return api<T>("/api/mirror", form);
}

/** You phone yourself. Your own voice picks up and gives you your own excuse. */
export function Mirror() {
  const [info, setInfo] = useState<Info | null>(null);
  const [board, setBoard] = useState<AppState | null>(null);
  const [stage, setStage] = useState<Stage>("start");
  const [clip, setClip] = useState<Clip | null>(null); // the voice of this call
  const [allowed, setAllowed] = useState<Clip | null>(null); // the voice you said yes with, so calling again doesn't ask twice
  const [heard, setHeard] = useState<Voiced | null>(null); // the last thing "you" said, to hear again
  const [lines, setLines] = useState<Line[]>([]);
  const [end, setEnd] = useState<End | null>(null);
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState("");
  const talk = useRef({ asks: 0, told: false });
  const sound = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode | null>(null);
  const call = useRef(0); // a reply that arrives after you hang up is dropped
  const newest = useRef<HTMLLIElement>(null);
  const result = useRef<HTMLDivElement>(null);

  useEffect(() => {
    openBoard().then(async (s) => { setBoard(s); setInfo(await api<Info>("/api/mirror")); }).catch((e) => setProblem(problemIn(e)));
    return () => { call.current++; void sound.current?.close(); sound.current = null; };
  }, []);

  // On a small phone the newest line would land below the screen.
  useEffect(() => {
    if (end) result.current?.scrollIntoView({ block: "nearest" });
    else if (lines.length > 1) newest.current?.scrollIntoView({ block: "center" });
  }, [lines, end]);

  const task = board?.tasks.find((t) => t.owner === "you" && t.status === "open") ?? null;
  const topic = task ? task.question ?? task.title : SAMPLE_TOPIC;

  /** Phones only let a page make sound after a tap, and an iPhone counts a tap when the finger lifts. */
  function unlock() {
    sound.current ??= new AudioContext();
    void sound.current.resume();
  }
  function ring() {
    const ctx = sound.current;
    if (!ctx) return;
    for (const at of [0, 0.9]) {
      const tone = ctx.createOscillator(), loud = ctx.createGain();
      tone.frequency.value = 425;
      loud.gain.value = 0.05;
      tone.connect(loud).connect(ctx.destination);
      tone.start(ctx.currentTime + at);
      tone.stop(ctx.currentTime + at + 0.5);
    }
  }
  function hush() {
    playing.current?.stop();
    playing.current = null;
    setSpeaking(false);
  }
  /** The permission lasts half an hour. After that the sentence has to be read again. */
  function forget(err: unknown) {
    if ((err as { status?: number }).status !== 403) return false;
    setAllowed(null); setClip(null); setStage("start");
    return true;
  }
  async function play(audio: Voiced | null) {
    hush();
    const ctx = sound.current;
    if (!audio || !ctx) return;
    const no = call.current;
    try {
      const buffer = await ctx.decodeAudioData(Uint8Array.from(atob(audio.data), (c) => c.charCodeAt(0)).buffer);
      if (no !== call.current) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => { if (playing.current === source) setSpeaking(false); };
      playing.current = source;
      setSpeaking(true);
      source.start();
    } catch { setSpeaking(false); } // the words are on screen anyway
  }

  async function dial(mine: Clip | null) {
    const no = ++call.current;
    hush();
    talk.current = { asks: 0, told: false };
    setClip(mine); setLines([]); setEnd(null); setHeard(null); setTyped(""); setProblem("");
    setStage("ringing");
    ring();
    try {
      const [got] = await Promise.all([send<Opened>(mine, task, { step: "open" }), new Promise((done) => setTimeout(done, 1800))]);
      if (no !== call.current) return;
      setLines([{ mine: false, text: got.line }]);
      setStage("call");
      setHeard(got.audio);
      void play(got.audio);
    } catch (err) {
      if (no !== call.current) return;
      forget(err);
      setStage("start");
      setProblem(problemIn(err));
    }
  }

  async function allow(wav: Blob) {
    const no = call.current;
    setBusy(true); setProblem("");
    try {
      const { token } = await send<{ token: string }>(null, null, { step: "consent", ref: wav });
      if (no !== call.current) return;
      setAllowed({ wav, token });
      await dial({ wav, token });
    } catch (err) {
      setProblem(problemIn(err));
    } finally {
      setBusy(false);
    }
  }

  async function say(what: { text: string } | { audio: Blob }) {
    const no = call.current;
    const written = "text" in what ? what.text : null;
    const before = lines.findLast((l) => !l.mine)?.text.slice(0, 200) ?? "";
    hush();
    setBusy(true); setProblem("");
    if (written) { setLines((old) => [...old, { mine: true, text: written }]); setTyped(""); } // shown at once, so nobody waits to see it
    try {
      const got = await send<Said>(clip, task, {
        step: "say", ...what, asks: String(talk.current.asks), told: String(talk.current.told),
        reason: (task && triedFor(task.id).at(-1)) || "decide", before,
      });
      if (no !== call.current) return;
      talk.current = { asks: got.asks, told: got.told };
      setLines((old) => [...old, ...(written ? [] : [{ mine: true, text: got.heard }]), { mine: false, text: got.line }]);
      if (got.over) setEnd({ beat: got.beat, asks: got.asks, heard: got.heard });
      setHeard(got.audio);
      void play(got.audio);
    } catch (err) {
      if (no !== call.current) return;
      if (written) { setLines((old) => old.slice(0, -1)); setTyped(written); }
      forget(err);
      setProblem(problemIn(err));
    } finally {
      setBusy(false);
    }
  }

  function hangUp() {
    call.current++;
    hush();
    setStage("start"); setEnd(null); setBusy(false); setProblem("");
  }
  function type(e: SubmitEvent) {
    e.preventDefault();
    if (typed.trim() && !busy) void say({ text: typed.trim() });
  }

  const voice = clip ? "AI copy of your voice" : "Ready-made voice, not yours";

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6" onPointerDownCapture={unlock} onPointerUpCapture={unlock} onClickCapture={unlock} onKeyDownCapture={unlock}>
      <header className="flex items-center gap-4">
        <Leaf look="you" top="ASLI KAL" middle="AAP" />
        <div className="min-w-0">
          <h1 lang="hi-Latn" className="headline text-3xl leading-none">Khud ko call karo</h1>
          <p className="mt-1 text-soft">{task ? "Waiting for you: " : "Sample question: "}<bdi>{topic}</bdi></p>
        </div>
      </header>

      {info && !info.on ? <p className="sheet px-5 py-4 font-semibold">This is switched off right now. <Link className="link" href="/board">Back to your board</Link></p>
      : !info ? !problem && <p role="status" className="skeleton h-24" />
      : stage === "start" ? (
        <>
          <section aria-labelledby="allow" className="sheet torn flex flex-col gap-3 px-5 pt-7 pb-5">
            <h2 id="allow" className="headline text-2xl leading-none">1. Say yes, in your own voice</h2>
            <p>Tap the button, read this aloud, then tap it again. It takes about {CONSENT_SECONDS - 3} seconds, and your voice is copied from that same clip.</p>
            <blockquote lang="hi" className="border-s-2 border-foreground ps-3 text-lg leading-relaxed font-bold">{CONSENT.hindi}</blockquote>
            <p lang="hi-Latn" translate="no" className="text-sm text-soft">{CONSENT.roman}</p>
            <HoldToSpeak idleLabel="Start" disabled={busy} maxSeconds={CONSENT_SECONDS + 2} onSound={(wav) => void allow(wav)} onProblem={setProblem} />
            <p role="status" className="text-sm font-semibold empty:hidden">{busy && "Checking what you read…"}</p>
            <p className="text-sm text-soft">Only copy your own voice. The clip stays in this tab and goes to Sarvam with each line. We don’t save it.</p>
          </section>
          {allowed && <button className="button self-start" disabled={busy} onClick={() => void dial(allowed)}><Icon name="phone" />Call again with your voice</button>}
          <button className="button-line self-start" disabled={busy} onClick={() => void dial(null)}><Icon name="phone" />Type instead, with a ready-made voice</button>
          {info.sample && <p className="text-sm font-semibold">Sample mode: you’ll hear beeps, not voices.</p>}
        </>
      ) : stage === "ringing" ? (
        <section role="status" className="sheet flex flex-col items-center gap-3 px-5 py-10 text-center">
          <p className="text-soft">Calling…</p>
          <p lang="hi-Latn" className="headline text-6xl leading-none motion-safe:animate-pulse">Aap</p>
          <p className="text-sm font-semibold">{voice}</p>
          <button className="button-line" onClick={hangUp}>Cancel</button>
        </section>
      ) : (
        <section aria-label="Call with yourself" className="sheet flex flex-col gap-4 px-5 pt-5 pb-5">
          <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
            <p><span lang="hi-Latn" className="headline text-2xl leading-none">Aap</span> <span className="text-sm font-semibold">{voice}{info.sample && " · sample"}</span></p>
            <button className="button-line shrink-0 whitespace-nowrap" onClick={end ? () => void dial(clip) : hangUp}>{end ? "Call again" : "Hang up"}</button>
          </div>
          <ol aria-live="polite" className="flex flex-col gap-3">
            {lines.map((l, i) => (
              <li key={i} ref={i === lines.length - 1 ? newest : undefined} className={l.mine ? "max-w-[85%] self-end rounded-sheet bg-paper-2 px-4 py-2.5" : "max-w-[85%] self-start border-s-2 border-thread ps-3 text-lg leading-snug font-bold"}>
                <span className="sr-only">{l.mine ? "You asked: " : "You answered: "}</span><bdi>{l.text}</bdi>
              </li>
            ))}
          </ol>
          {heard && !speaking && !busy && <button className="button-quiet self-start" onClick={() => void play(heard)}><Icon name="wave" />Hear that again</button>}
          {!end && (
            <>
              <HoldToSpeak disabled={busy || speaking} maxSeconds={25} onSound={(audio) => void say({ audio })} onProblem={setProblem} />
              <form onSubmit={type} className="flex gap-2.5">
                <label className="sr-only" htmlFor="mirror-say">Or type what you would say to yourself</label>
                <input id="mirror-say" dir="auto" className="field min-w-0 flex-1" autoComplete="off" maxLength={300} value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Kya rok raha hai?" />
                <button className="button" disabled={busy || !typed.trim()}>Send</button>
              </form>
              <p role="status" className="text-sm text-soft">{busy ? "You’re thinking…" : "Get one small step out of yourself, with a time."}</p>
            </>
          )}
          {end && <div ref={result}><Result end={end} task={task} /></div>}
        </section>
      )}
      <p role="alert" className="font-semibold empty:hidden">{problem}</p>
    </main>
  );
}

function Result({ end, task }: { end: End; task: Task | null }) {
  const caught = end.beat === "yes";
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-4">
      <h2 role="status" lang="hi-Latn" className="headline text-2xl leading-none">
        {caught ? `You caught yourself in ${end.asks} ${end.asks === 1 ? "question" : "questions"}.` : "No step this time."}</h2>
      {caught && task && <Reminder task={task} said={end.heard} />}
      {caught && !task && <p className="text-soft">That was a sample question, so no reminder is saved.</p>}
      <Link className="link min-h-11 self-start font-semibold" href={task ? `/board#task-${task.id}` : "/board"}>{task ? "Send your answer on the board" : "See your board"}</Link>
    </div>
  );
}

/** What you offered, as a reminder once you say so. The time is read by rules, and you see it first. */
function Reminder({ task, said }: { task: Task; said: string }) {
  const id = useId();
  const [text, setText] = useState(() => withDigits(said).slice(0, 80));
  const [now] = useState(() => Date.now());
  const [saved, setSaved] = useState(false);
  const read = readWhen(text, now);
  const when = read.due && read.due > now ? clock(read.due, now, "en-IN") : null;
  if (saved) return <p role="status" className="font-semibold">Saved. Pakku rings <bdi>{when}</bdi>.</p>;
  return (
    <form className="flex flex-col gap-2.5" onSubmit={(e) => {
      e.preventDefault();
      if (!when) return;
      remindToAnswer(task.id, read.text || text, read.due!);
      setSaved(true);
    }}>
      <label htmlFor={id} className="label">Your step and its time</label>
      <input id={id} dir="auto" className="field" autoComplete="off" maxLength={80} value={text} onChange={(e) => setText(e.target.value)} />
      <p className={`text-sm ${when ? "text-soft" : "font-semibold"}`}>{when ? `Rings ${when}.` : "Add a time we can read, such as “raat 9 baje” or “20 min”."}</p>
      <button className="button-line self-start" disabled={!when}>Remind me</button>
    </form>
  );
}
