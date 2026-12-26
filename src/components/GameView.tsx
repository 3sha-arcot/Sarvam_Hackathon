"use client";
import Link from "next/link";
import { useState } from "react";
import type { AppState, CallResult, Role, Task } from "@/contracts/types";
import { CallPanel } from "@/voice/CallPanel";
import { api, problemIn } from "./api";
import { CallOutcome } from "./CallOutcome";
import { bahanaPayload, buildGameCard, ROLES, roleOption, type GameCard } from "./game";
import { DisplayLanguage, Label } from "./Locale";
import { Leaf } from "./Leaf";

type Stage = "pick" | "call" | "check" | "result";

/** Renders the shareable PNG result card in the tear-off calendar look. */
async function renderCardPng(card: GameCard, roleLabel: string): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#d5e4de";
  ctx.fillRect(0, 0, 1080, 1080);

  // Paper card
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(100, 120, 880, 840);
  // Top strip
  ctx.fillStyle = card.verdict === "pinned_down" ? "#c4202f" : "#14273d";
  ctx.fillRect(100, 120, 880, 120);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 44px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(card.hinglish.toUpperCase(), 540, 196);

  ctx.fillStyle = "#14273d";
  ctx.font = "800 84px system-ui, sans-serif";
  ctx.fillText(card.heading, 540, 390);

  ctx.fillStyle = card.verdict === "pinned_down" ? "#c4202f" : "#14273d";
  ctx.font = "700 50px system-ui, sans-serif";
  ctx.fillText(card.title, 540, 490);

  if (card.quote) {
    ctx.fillStyle = "#4c6072";
    ctx.font = "500 38px system-ui, sans-serif";
    const line = `“${card.quote.slice(0, 72)}${card.quote.length > 72 ? "…" : ""}”`;
    ctx.fillText(line, 540, 640);
  }

  ctx.fillStyle = "#4c6072";
  ctx.font = "600 32px system-ui, sans-serif";
  ctx.fillText(`Bahana Challenge · ${roleLabel}`, 540, 820);
  ctx.fillStyle = "#14273d";
  ctx.font = "700 34px system-ui, sans-serif";
  ctx.fillText("Kal Pakka", 540, 880);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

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
          title: `${card.heading} — Kal Pakka`,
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

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 pt-6 pb-10">
      <DisplayLanguage />
      <header className="flex items-center gap-4">
        <Leaf look={card?.verdict === "pinned_down" ? "you" : "none"}
          top={card ? card.hinglish : "kab?"}
          middle={card ? (card.verdict === "pinned_down" ? "!" : "✓") : "aap"} />
        <div>
          <h1 className="headline text-3xl leading-none">Bahana Challenge</h1>
          <p className="mt-1.5 text-soft">
            {stage === "pick" ? "Pick a role and try not to give a date."
              : `You play the ${meta.label.toLowerCase()}.`}
          </p>
        </div>
      </header>

      {stage === "pick" && (
        <section className="flex flex-col gap-4">
          <p className="text-lg">
            Kal Pakka will call you and ask for one firm day. You have <strong>45 seconds</strong> to dodge politely.
          </p>
          <div className="grid gap-3">
            {ROLES.map((item) => (
              <button key={item.role} disabled={busy}
                className="flex cursor-pointer flex-col items-start rounded-xl border-2 border-foreground bg-paper px-5 py-4 text-start disabled:opacity-50"
                onClick={() => void startRole(item.role)}>
                <span className="headline text-2xl">{item.label}</span>
                <span className="text-sm text-soft"><Label name="work" /> · <bdi>{item.taskHint}</bdi></span>
              </button>
            ))}
          </div>
          <Link href="/board" className="self-start text-soft underline underline-offset-4">
            Back to the kitchen story
          </Link>
        </section>
      )}

      {stage === "call" && task && (
        <section className="flex flex-col gap-4">
          <p className="text-sm text-soft">Job: {task.title}. Try to dodge without hanging up on them.</p>
          <CallPanel taskId={task.id} kind="game" suggestions={meta.suggestions} onResult={handleResult} />
          <button className="self-start cursor-pointer text-soft underline underline-offset-4" onClick={playAgain}>
            Pick another role
          </button>
        </section>
      )}

      {stage === "check" && task && result && (
        <CallOutcome task={task} result={result} onState={setState} onResult={handleResult} onClose={playAgain} />
      )}

      {stage === "result" && card && result && (
        <section className="flex flex-col gap-6">
          <div className="overflow-hidden rounded-xl bg-paper shadow-[0_2px_0_rgb(20_39_61/0.2),0_5px_0_-1px_var(--paper),0_7px_0_-1px_rgb(20_39_61/0.2)]">
            <div className={`px-5 py-3 text-center text-lg font-bold text-white ${card.verdict === "pinned_down" ? "bg-red" : "bg-foreground"}`}>
              {card.hinglish}
            </div>
            <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
              <h2 className="headline text-5xl leading-none">{card.heading}</h2>
              <p className={`text-2xl font-bold ${card.verdict === "pinned_down" ? "text-red" : "text-foreground"}`}>
                {card.title}
              </p>
              {card.quote && (
                <blockquote className="mt-2 max-w-md text-lg text-soft">“{card.quote}”</blockquote>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button className="button" onClick={() => void shareCard()}>Share my card</button>
            <button className="button-line" onClick={playAgain}>Play again</button>
          </div>
          {shareNote && <p role="status" className="text-sm text-soft">{shareNote}</p>}

          {result.understanding.quote.trim() && (
            <div className="flex flex-col gap-3 rounded-xl border border-foreground/20 bg-paper p-4">
              {saved ? (
                <p role="status" className="font-semibold">Saved without your name. Thank you!</p>
              ) : (
                <>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
                      className="mt-1 size-5 shrink-0 accent-foreground" />
                    <span>Share my words, without my name, to help test Hinglish AI</span>
                  </label>
                  <button className="button-line self-start" disabled={!consent || busy}
                    onClick={() => void submitConsent()}>
                    {busy ? "Saving…" : "Save my excuse"}
                  </button>
                </>
              )}
            </div>
          )}

          <Link href="/board" className="self-start text-soft underline underline-offset-4">
            Try the kitchen story
          </Link>
        </section>
      )}

      {problem && <p role="alert" className="text-sm font-semibold">{problem}</p>}
    </main>
  );
}
