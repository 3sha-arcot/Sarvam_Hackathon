"use client";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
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

export interface Finished { turns: Turn[]; interactionId: string | null }

interface Props {
  start: Pick<CallStart, "callId" | "mode" | "variables" | "language" | "greeting" | "note" | "recordingAvailable">;
  /** Story calls last 2 minutes; Bahana Challenge game calls last 45 seconds. */
  kind?: CallKind;
  /** Gets the agent's next typed line. `turns` already includes the new message. */
  say: (text: string, turns: Turn[]) => Promise<{ reply: string; ended: boolean }>;
  onEnd: (result: Finished) => void;
  /** Ways the call can go, line by line, for someone who doesn't know what to say. */
  suggestions?: string[][];
}

type Stage = "ready" | "connecting" | "voice" | "text" | "ended";

/** One conversation, by voice or by typing. Both use the same script. */
export function Conversation({ start, kind = "story", say, onEnd, suggestions = [] }: Props) {
  const language = start.language ?? "hi-IN";
  const locale = normalizeLocale(language)!;
  const tag = localeTag(locale);
  const l = labels[language];
  const [recording, setRecording] = useState(false);
  const maxVoiceMs = voiceLimitMs(kind);
  const maxVoiceSec = Math.round(maxVoiceMs / 1000);
  const maxTextTurns = textLimit(kind);
  const opening: Turn = { who: "agent", text: start.greeting ?? fill(GREETING, forAgent(start.variables)) };
  const [stage, setStage] = useState<Stage>(start.mode === "text" ? "text" : "ready");
  const [state, setState] = useState<CallState>("listening");
  const [secondsLeft, setSecondsLeft] = useState(maxVoiceSec);
  const [turns, setTurns] = useState<Turn[]>([opening]);
  const [note, setNote] = useState(start.mode === "text" ? start.note ?? "Voice calls are off right now, so please type." : "");
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const box = useRef<HTMLElement>(null);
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

  async function call() {
    setNote("");
    setStage("connecting");
    const dialing = new AbortController();
    live.current.dialing = dialing;
    let limit: ReturnType<typeof setTimeout> | undefined;
    try {
      const active = await connect(start.callId, start.variables, {
        onState: setState,
        onTurn: (t) => update(addTurn(live.current.turns, t)),
        onEnd: ({ interactionId, dropped }) => {
          clearTimeout(limit);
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

  // The ready answers are in Hindi, so a call in another language has its own.
  const other = start.language && start.language !== "hi-IN" ? start.language : null;
  const said = turns.filter((t) => t.who === "contact").length;
  const taps = other ? (said < 2 ? toAnswer(other).flat() : []) : toTry(suggestions, turns.filter((t) => t.who === "contact").map((t) => t.text));

  const status = {
    ready: "", connecting: "Connecting…", ended: "Call ended",
    voice: state === "speaking" ? "Agent is speaking" : "Listening to you",
    text: waiting ? "Agent is typing…" : "",
  }[stage];
  const button = "rounded-xl px-4 py-3 font-medium disabled:opacity-50";
  const solid = `${button} bg-foreground text-background`;
  const outline = `${button} border border-foreground/30`;

  return (
    <section lang={tag} dir={direction(locale)} ref={box} aria-label="Call" className="flex flex-col gap-4">
      <p role="status" className="flex min-h-6 items-center gap-2 text-sm">
        {stage === "voice" && (
          <span aria-hidden className={`size-3 rounded-full ${state === "speaking"
            ? "bg-amber-500" : "bg-emerald-500 motion-safe:animate-pulse"}`} />
        )}
        {status}
        {stage === "voice" && kind === "game" && (
          <span className="ml-auto tabular-nums opacity-70">{secondsLeft}s left</span>
        )}
      </p>

      {stage !== "ready" && stage !== "connecting" && (
        <ol lang={tag} aria-live="polite" className="flex flex-col gap-2">
          {turns.map((t, i) => (
            <li dir="auto" key={i} className={`max-w-[85%] rounded-2xl px-4 py-2 ${t.who === "agent"
              ? "self-start bg-foreground/10" : "self-end bg-foreground text-background"}`}>
              <span className="sr-only">{t.who === "agent" ? "Agent: " : "You: "}</span>{t.text}
            </li>
          ))}
        </ol>
      )}

      {note && <p role="alert" className="text-sm">{note}</p>}

      {(stage === "ready" || stage === "connecting") && (
        <div className="flex flex-col gap-2">
          <button className={solid} onClick={call} disabled={stage === "connecting"}>Start call</button>
          <button className={outline} onClick={() => typeInstead()}>Type instead</button>
          <p className="text-sm opacity-70">
            The call is recorded and lasts up to {kind === "game" ? "45 seconds" : "2 minutes"}.
          </p>
        </div>
      )}
      {stage === "voice" && (
        <button className={outline} onClick={() => live.current.call?.hangUp()}>End call</button>
      )}
      {stage === "text" && (
        <>
          {start.recordingAvailable && start.callId !== "practice" && <RecordedReply callId={start.callId} language={language}
            disabled={waiting || !!draft} onBusy={setRecording}
            onDraft={(text, hint) => { setDraft(text); setNote(hint); }} />}
          <form onSubmit={(e: SubmitEvent) => { e.preventDefault(); void send(draft); }} className="flex gap-2">
            <label className="sr-only" htmlFor="reply">{other ? l.type : "Your reply"}</label>
            <input id="reply" dir="auto" disabled={recording || waiting} lang={tag} autoFocus autoComplete="off" maxLength={500} value={draft}
              onChange={(e) => setDraft(e.target.value)} placeholder={start.language ? l.type : "Parso tak ho jayega…"}
              className="min-w-0 flex-1 rounded-xl border border-foreground/30 bg-transparent px-4 py-3" />
            <button className={solid} disabled={waiting || recording || !draft.trim()}>{other ? l.send : "Send"}</button>
          </form>
          {taps.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{other ? l.type : "Not sure what to say? Tap an answer."}</h3>
              {taps.map((line) => (
                <button key={line} lang={tag} className={`${outline} text-start`} disabled={waiting || recording} onClick={() => send(line)}>{line}</button>
              ))}
            </div>
          )}
          <button className={outline} disabled={waiting || recording} onClick={() => end(null)}>{other ? l.end : "End chat"}</button>
        </>
      )}
      {suggestions.length > 0 && (stage === "ready" || stage === "connecting" || stage === "voice") && (
        <div>
          <h3 className="text-sm font-semibold">Not sure what to say? Try one of these.</h3>
          <ul className="mt-1.5 flex flex-col gap-1">
            {(other ? toAnswer(other) : suggestions).map(([line]) => <li key={line} className="text-lg leading-snug">“{line}”</li>)}
          </ul>
        </div>
      )}
    </section>
  );
}
