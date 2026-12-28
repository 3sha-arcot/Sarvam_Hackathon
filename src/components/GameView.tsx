"use client";
import Link from "next/link";
import { useState } from "react";
import type { AppState, CallResult, Role, Task } from "@/contracts/types";
import { CallPanel } from "@/voice/CallPanel";
import { api, problemIn } from "./api";
import { CallOutcome } from "./CallOutcome";
import { DangalCard } from "./DangalDoor";
import { Icon } from "./icons";
import { bahanaPayload, buildGameCard, ROLES, roleOption } from "./game";
import { renderCardPng } from "./game-card";
import { Label, T } from "./Locale";
import { Leaf } from "./Leaf";
import { Mug, puppetFor } from "./Mug";
import { Shell } from "./Shell";

type Stage = "pick" | "call" | "check" | "result";

/** Bahana Challenge: pick a role, dodge for 45 seconds, see your card, and optionally share your words. */
export function GameView() {
  const [stage, setStage] = useState<Stage>("pick");
  const [role, setRole] = useState<Role>("tailor");
  const [state, setState] = useState<AppState | null>(null);
  const [result, setResult] = useState<CallResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [consent, setConsent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [shareNote, setShareNote] = useState("");

  const task: Task | undefined = state?.tasks[0];
  const meta = roleOption(role);
  const card = result ? buildGameCard(result) : null;

  async function startRole(chosen: Role) {
    setBusy(true);
    setProblem("");
    setRole(chosen);
    setResult(null);
    setConsent(false);
    setSaved(false);
    setShareNote("");
    try {
      const next = await api<AppState>("/api/session", { kind: "game", role: chosen });
      setState(next);
      setStage("call");
    } catch (err) {
      setProblem(problemIn(err));
    } finally {
      setBusy(false);
    }
  }

  function handleResult(next: CallResult) {
    setResult(next);
    setState(next.state);
    setStage(buildGameCard(next) ? "result" : "check");
  }

  async function submitConsent() {
    if (!result) return;
    const body = bahanaPayload(result, consent);
    if (!body) return;
    setBusy(true);
    setProblem("");
    try {
      await api<{ ok: true }>("/api/bahana", body);
      setSaved(true);
    } catch (err) {
      setProblem(problemIn(err));
    } finally {
      setBusy(false);
    }
  }

  async function shareCard() {
    if (!card) return;
    setShareNote("");
    const blob = await renderCardPng(card, meta.label);
    if (!blob) {
      setShareNote("Could not make the card image.");
      return;
    }
    const file = new File([blob], "kal-pakka-bahana.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: `${card.heading} | Kal Pakka`,
          text: `${card.title} (${card.hinglish})`,
          files: [file],
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to download.
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kal-pakka-bahana.png";
    a.click();
    URL.revokeObjectURL(url);
    setShareNote("Card image downloaded.");
  }

  function playAgain() {
    setStage("pick");
    setResult(null);
    setState(null);
    setConsent(false);
    setSaved(false);
    setShareNote("");
    setProblem("");
  }

  const caught = card?.verdict === "pinned_down";
  return (
    <Shell here="game" workspace={null}>
    <main className={`mx-auto flex w-full flex-1 flex-col gap-8 ${stage === "pick" ? "max-w-6xl lg:pt-8" : "max-w-xl"}`}>
      {stage === "pick" ? (
        <>
          <div className="grid items-center gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
            <header className="max-w-2xl">
              <h1 className="poster">Bahana Challenge</h1>
              <p className="mt-5 text-xl leading-snug"><T k="gameRule" /></p>
            </header>
            <DangalCard />
          </div>
          <div className="grid gap-5 pt-2 sm:grid-cols-3 lg:gap-8">
            {ROLES.map((item, i) => (
              <button key={item.role} disabled={busy} onClick={() => void startRole(item.role)}
                className={`group sheet flex cursor-pointer flex-col justify-between gap-4 overflow-hidden text-start transition-transform duration-200 ease-(--ease-paper) hover:-translate-y-1 active:translate-y-0 disabled:opacity-50 ${["sm:-rotate-1", "sm:rotate-[0.6deg]", "sm:-rotate-[0.5deg]"][i]}`}>
                <span className="nook"><Mug bare who={puppetFor(item.label) ?? "carp"} className="mx-auto w-48! transition-transform duration-300 group-hover:-rotate-4" /></span>
                <span className="px-5 font-semibold text-soft"><bdi>{item.taskHint}</bdi></span>
                <span lang="hi-Latn" className="px-5 text-lg leading-snug font-bold">“{item.suggestions[0][0]}”</span>
                <span className="flex w-full items-end justify-between gap-3 px-5 pb-4">
                  <span className="headline text-4xl leading-[0.95]">{item.label}</span>
                  <Icon name="phone" size={26} className="mb-1 shrink-0 text-soft transition-transform group-hover:-rotate-12 group-hover:text-foreground" />
                </span>
              </button>
            ))}
          </div>
          <Link href="/board" className="link self-start py-1 text-soft">Back to the kitchen story</Link>
        </>
      ) : (
        <header className="flex items-center gap-5">
          <Leaf look={caught ? "you" : "none"} top={card ? card.hinglish : "kab?"} middle={card ? (caught ? "!" : "✓") : "aap"} />
          <div>
            <h1 className="headline text-3xl leading-none">Bahana Challenge</h1>
            <p className="mt-1.5 text-soft">You play the {meta.label.toLowerCase()}.</p>
          </div>
        </header>
      )}

      {stage === "call" && task && (
        <section className="flex flex-col gap-4">
          <p className="text-soft"><Label name="work" />: <bdi>{task.title}</bdi>. <span>Try to dodge without hanging up on them.</span></p>
          <CallPanel taskId={task.id} kind="game" suggestions={meta.suggestions} onResult={handleResult} />
          <button className="link self-start py-1 text-soft" onClick={playAgain}>Pick another role</button>
        </section>
      )}

      {stage === "check" && task && result && (
        <CallOutcome task={task} result={result} onState={setState} onResult={handleResult} onClose={playAgain} />
      )}

      {stage === "result" && card && result && (
        <section className="flex flex-col gap-7">
          <div className="sheet leaf relative origin-top overflow-hidden motion-safe:animate-settle">
            <div className={`px-5 pt-3.5 pb-2 text-center text-lg font-bold text-white ${caught ? "bg-red" : "bg-foreground"}`}>{meta.label}: {task?.title}</div>
            <div className="flex flex-col items-center gap-4 px-6 pt-12 pb-9 text-center">
              {/* The stamp lands once. Its words are also the page's heading. */}
              <p className={`headline -rotate-6 rounded-lg border-[5px] px-5 pt-3.5 pb-1 text-[clamp(2.4rem,11vw,4.2rem)] leading-none uppercase [animation-delay:500ms] motion-safe:animate-stamp ${caught ? "border-red text-red" : "border-done text-done"}`}>{card.hinglish}</p>
              <h2 className="headline mt-3 text-4xl leading-none">{card.heading}</h2>
              <p className="text-xl font-bold">{card.title}</p>
              {card.quote && <blockquote dir="auto" className="max-w-md text-lg text-soft">“{card.quote}”</blockquote>}
            </div>
          </div>

          <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
            <button className="button" onClick={() => void shareCard()}><Icon name="share" />Share my card</button>
            <button className="button-line" onClick={playAgain}>Play again</button>
          </div>
          {shareNote && <p role="status" className="text-sm text-soft">{shareNote}</p>}

          {result.understanding.quote.trim() && (
            <div className="flex flex-col gap-3 border-t border-line pt-5">
              {saved ? <p role="status" className="font-semibold">Saved without your name. Thank you!</p> : (
                <>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="check mt-0.5" />
                    <span>Share my words, without my name, to help test Hinglish AI</span>
                  </label>
                  <button className="button-line self-start" disabled={!consent || busy} onClick={() => void submitConsent()}>{busy ? "Saving…" : "Save my excuse"}</button>
                </>
              )}
            </div>
          )}
          <Link href="/board" className="link self-start py-1 text-soft">Try the kitchen story</Link>
        </section>
      )}

      {problem && <p role="alert" className="text-sm font-semibold">{problem}</p>}
    </main>
    </Shell>
  );
}
