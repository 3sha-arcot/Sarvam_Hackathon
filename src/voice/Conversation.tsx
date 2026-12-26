"use client";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import type { Lang } from "@/contracts/extras";
import type { CallStart, Turn } from "@/contracts/types";
import { fill, GREETING } from "../../agent/prompt.ts";
import { toAnswer } from "@/core/call-words";
import { connect, type Call, type CallState } from "./connect";
import { textLimit, voiceLimitMs, type CallKind } from "./limits";
import { forAgent } from "./script";
import { toTry } from "./to-try";
import { direction, localeTag, normalizeLocale } from "@/core/languages";
import { RecordedReply } from "./RecordedReply";
import { labels } from "./labels";
import { addTurn } from "./turns";
import { Icon } from "@/components/icons";
import { quiet, VoiceRing, type Levels } from "@/components/VoiceRing";

export interface Finished { turns: Turn[]; interactionId: string | null }

type Booked = Pick<CallStart, "callId" | "mode" | "variables" | "language" | "greeting" | "note" | "recordingAvailable">;

interface Props {
  /** A call that is booked already. Without one, `book` runs when they choose to talk or to type. */
  start?: Booked;
  book?: (typed: boolean) => Promise<Booked>;
  /** What the contact speaks, as far as we know before booking. */
  language?: Lang;
  /** Story calls last 2 minutes; Bahana Challenge game calls last 45 seconds. */
  kind?: CallKind;
  /** Gets the agent's next typed line. `turns` already includes the new message. */
  say: (text: string, turns: Turn[]) => Promise<{ reply: string; ended: boolean }>;
  onEnd: (result: Finished) => void;
  /** Ways the call can go, line by line, for someone who doesn't know what to say. */
  suggestions?: string[][];
}

type Stage = "ready" | "booking" | "connecting" | "voice" | "text" | "ended";

const openingOf = (s: Booked): Turn => ({ who: "agent", text: s.greeting ?? fill(GREETING, forAgent(s.variables)) });
const VOICE_OFF = "Voice calls are off right now, so please type.";

/** One conversation, by voice or by typing. Both use the same script. */
export function Conversation({ start, book, language: expected, kind = "story", say, onEnd, suggestions = [] }: Props) {
  const [booked, setBooked] = useState<Booked | null>(start ?? null);
  const language = (booked ? booked.language : expected) ?? "hi-IN";
  const locale = normalizeLocale(language)!;
  const tag = localeTag(locale);
  // The ready answers and the buttons are for a Hindi call. Another language has its own.
  const other = language !== "hi-IN" ? language : null;
  const l = labels[other ?? "en-IN"];
  const [recording, setRecording] = useState(false);
  const maxVoiceMs = voiceLimitMs(kind);
  const maxVoiceSec = Math.round(maxVoiceMs / 1000);
  const maxTextTurns = textLimit(kind);
  const [stage, setStage] = useState<Stage>(start?.mode === "text" ? "text" : "ready");
  const [state, setState] = useState<CallState>("listening");
  const [secondsLeft, setSecondsLeft] = useState(maxVoiceSec);
  const [turns, setTurns] = useState<Turn[]>(start ? [openingOf(start)] : []);
  const [note, setNote] = useState(start?.mode === "text" ? start.note ?? VOICE_OFF : "");
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const box = useRef<HTMLElement>(null);
  const levels = useRef<Levels>(quiet()); // changes many times a second, so it's not state
  const live = useRef({ turns, call: null as Call | null, dialing: null as AbortController | null, gone: false });

  useEffect(() => {
    const ref = live.current;
    ref.gone = false;
    return () => { ref.gone = true; ref.dialing?.abort(); ref.call?.hangUp(); };
  }, []);

  useEffect(() => {
    if (stage !== "voice") return;
    const deadline = Date.now() + maxVoiceMs;
    const tick = setInterval(() => {
      setSecondsLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 250);
    return () => clearInterval(tick);
  }, [stage, maxVoiceMs]);

  // Keep the newest line and the buttons under it in view.
  useEffect(() => {
    if (turns.length > 1) box.current?.scrollIntoView({ block: "end" });
  }, [turns, waiting]);

  function update(next: Turn[]) {
    live.current.turns = next;
    setTurns(next);
  }

  function end(interactionId: string | null) {
    setStage("ended");
    onEnd({ turns: live.current.turns, interactionId });
  }

  function typeInstead(why = "") {
    live.current.dialing?.abort(); // if the call is still connecting, it must not start later
    setNote(why);
    setStage("text");
  }

  /** Books the call, the first time they choose. Null when it couldn't be booked, or they've gone. */
  async function booking(typed: boolean): Promise<Booked | null> {
    if (booked || !book) return booked;
    setNote("");
    setStage("booking");
    try {
      const next = await book(typed);
      if (live.current.gone) return null;
      setBooked(next);
      update([openingOf(next)]);
      return next;
    } catch (err) {
      if (live.current.gone) return null;
      setNote(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStage("ready");
      return null;
    }
  }

  async function type() {
    if (await booking(true)) typeInstead();
  }

  async function call() {
    const start = await booking(false);
    if (!start) return;
    if (start.mode === "text") return typeInstead(start.note ?? VOICE_OFF);
    setNote("");
    setStage("connecting");
    const dialing = new AbortController();
    live.current.dialing = dialing;
    let limit: ReturnType<typeof setTimeout> | undefined;
    try {
      const active = await connect(start.callId, start.variables, {
        onState: setState,
        onTurn: (t) => update(addTurn(live.current.turns, t)),
        onLevel: (who, rms) => { levels.current[who === "agent" ? "agent" : "you"] = rms; },
        onEnd: ({ interactionId, dropped }) => {
          clearTimeout(limit);
          levels.current = quiet();
          live.current.call = null;
          if (live.current.gone) return;
          if (dropped) typeInstead("The call dropped. You can finish it by typing.");
          else end(interactionId);
        },
      }, dialing.signal);
      if (live.current.gone) return active.hangUp();
      live.current.call = active;
      setSecondsLeft(maxVoiceSec);
      limit = setTimeout(active.hangUp, maxVoiceMs);
      setStage("voice");
    } catch (err) {
      if (live.current.gone || dialing.signal.aborted) return; // they already chose to type
      const name = err instanceof Error ? err.name : "";
      typeInstead(name === "NotAllowedError" ? "The microphone is blocked. You can type instead."
        : name === "NotFoundError" ? "We couldn't find a microphone. You can type instead."
        : "The call couldn't start. You can type instead.");
    }
  }

  async function send(words: string) {
    const text = words.trim();
    if (!text || waiting || recording) return;
    const before = live.current.turns;
    const after: Turn[] = [...before, { who: "contact", text }];
    update(after);
    setDraft("");
    setNote("");
    setWaiting(true);
    try {
      const { reply, ended } = await say(text, after);
      if (live.current.gone) return;
      update([...after, { who: "agent", text: reply }]);
      if (ended || after.filter((t) => t.who === "contact").length >= maxTextTurns) end(null);
    } catch {
      if (live.current.gone) return;
      update(before); // give the words back so nothing is lost
      setDraft(text);
      setNote(l.error);
    } finally {
      setWaiting(false);
    }
  }

  const said = turns.filter((t) => t.who === "contact").length;
  const taps = other ? (said < 2 ? toAnswer(other).flat() : []) : toTry(suggestions, turns.filter((t) => t.who === "contact").map((t) => t.text));

  const status = {
    ready: "", booking: "One moment…", connecting: "Connecting…", ended: "Call ended",
    voice: state === "speaking" ? "Agent is speaking" : "Listening to you",
    text: waiting ? "Agent is typing…" : "",
  }[stage];
  const waitingToStart = stage === "ready" || stage === "booking" || stage === "connecting";
  const onCall = waitingToStart || stage === "voice";
  const clock = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const tips = suggestions.length > 0 && onCall && (
    <div className="border-t border-line pt-4">
      <h3 className="text-sm font-semibold">Not sure what to say? Try one of these.</h3>
      <ul className="mt-1.5 flex flex-col gap-1">
        {(other ? toAnswer(other) : suggestions).map(([line]) => <li key={line} className="text-lg leading-snug">“{line}”</li>)}
      </ul>
    </div>
  );

  return (
    <section lang={tag} dir={direction(locale)} ref={box} aria-label="Call" className="flex flex-col gap-4">
      {onCall ? (
        <VoiceRing levels={levels} voice={stage !== "voice" ? "nobody" : state === "speaking" ? "agent" : "you"}>
          <p role="status" className="headline text-xl leading-tight">{status || "Ready when you are"}</p>
          {stage === "voice" && <p className="mt-1 text-sm tabular-nums text-soft">{kind === "game" ? `${secondsLeft}s left` : `${clock} left`}</p>}
        </VoiceRing>
      ) : <p role="status" className="text-sm text-soft empty:-mb-4">{status}</p>}

      {!waitingToStart && (
        <ol lang={tag} aria-live="polite" className="flex flex-col gap-2.5">
          {turns.map((t, i) => (
            <li dir="auto" key={i} className={`max-w-[88%] px-4 pt-3 pb-2 leading-snug motion-safe:animate-arrive ${t.who === "agent"
              ? "self-start rounded-[4px_14px_14px_14px] border-s-[3px] border-thread bg-paper shadow-pinned" : "self-end rounded-[14px_4px_14px_14px] bg-foreground text-on-ink"}`}>
              <span className="sr-only">{t.who === "agent" ? "Agent: " : "You: "}</span>{t.text}
            </li>
          ))}
        </ol>
      )}

      {note && <p role="alert" className="rounded-control border border-dashed border-foreground/40 px-3.5 pt-2.5 pb-1.5 text-sm">{note}</p>}

      {waitingToStart && (
        <div className="flex flex-col gap-2.5">
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button className="button sm:order-2" onClick={call} disabled={stage !== "ready"}><Icon name="phone" />Start call</button>
            <button className="button-line" disabled={stage === "booking"} onClick={() => void type()}><Icon name="keyboard" />Type instead</button>
          </div>
          <p className="text-center text-sm text-soft">
            The call is recorded and lasts up to {kind === "game" ? "45 seconds" : "2 minutes"}.
          </p>
        </div>
      )}
      {stage === "voice" && (
        <button className="button-line" onClick={() => live.current.call?.hangUp()}><Icon name="hangup" />End call</button>
      )}
      {stage === "text" && (
        <>
          {booked?.recordingAvailable && booked.callId !== "practice" && <RecordedReply callId={booked.callId} language={language} words={l}
            disabled={waiting || !!draft} onBusy={setRecording}
            onDraft={(text, hint) => { setDraft(text); setNote(hint); }} />}
          <form onSubmit={(e: SubmitEvent) => { e.preventDefault(); void send(draft); }} className="flex gap-2.5">
            <label className="sr-only" htmlFor="reply">{other ? l.type : "Your reply"}</label>
            <input id="reply" dir="auto" disabled={recording || waiting} lang={tag} autoFocus autoComplete="off" maxLength={500} value={draft}
              onChange={(e) => setDraft(e.target.value)} placeholder={other ? l.type : "Parso tak ho jayega…"} className="field min-w-0 flex-1" />
            <button className="button" disabled={waiting || recording || !draft.trim()}>{other ? l.send : "Send"}</button>
          </form>
          {taps.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{other ? l.type : "Not sure what to say? Tap an answer."}</h3>
              {taps.map((line) => (
                <button key={line} lang={tag} className="button-line justify-start text-start font-normal" disabled={waiting || recording} onClick={() => send(line)}>{line}</button>
              ))}
            </div>
          )}
          <button className="button-quiet self-center" disabled={waiting || recording} onClick={() => end(null)}>{other ? l.end : "End chat"}</button>
        </>
      )}
      {tips}
    </section>
  );
}
