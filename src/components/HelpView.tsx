"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Feature, Workspace } from "@/contracts/extras";
import { api } from "./api";
import { Dialog } from "./Dialog";
import { useAttempt, useLoaded } from "./hooks";
import { chooseUI, useChoice } from "./Locale";
import { htmlLanguage } from "./messages";
import { LangPicker } from "./LangPicker";
import { Shell } from "./Shell";

const NAMES: Record<Feature, string> = {
  document: "Reading photos and PDFs", translate: "Translation", memory: "Search by meaning", dictate: "Speaking your answer",
  speech: "Reading aloud", dub: "Dubbing a clip", translate_document: "Translated pages", meeting: "Long recordings",
  teammate: "Plan my day", voice: "Voice calls", clip: "Hearing a quote",
};
const STATE = { live: "Works", sample: "Sample", off: "Off" };

/** Your languages, what works here, and how to delete everything. */
export function HelpView() {
  const { data: w, setData, problem: broken } = useLoaded<Workspace>("/api/workspace");
  const { busy, problem, attempt } = useAttempt();
  const [asking, setAsking] = useState<"own" | "delete" | null>(null);
  const router = useRouter();
  const save = (body: object) => attempt("Saving…", async () => setData(await api<Workspace>("/api/workspace", body)));
  const sure = () => attempt("One moment…", async () => {
    if (asking === "delete") { await api("/api/session", undefined, "DELETE"); router.push("/"); }
    else { await api("/api/session", { kind: "own", replace: true }); router.push("/board"); }
  });
  const choice = useChoice();
  const ready = w?.features.document.why !== "This isn't set up here yet."; // both need the new tables
  const until = w && new Intl.DateTimeFormat(htmlLanguage(choice ?? w.uiLang), { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(w.expiresAt));
  return (
    <Shell here="help" workspace={w}>
      <main className="flex flex-col gap-9">
        <h1 className="headline text-3xl leading-none">Settings and help</h1>
        {!w && !broken && <p role="status" className="text-soft">Opening…</p>}
        <p role="alert" className="font-semibold empty:hidden">{problem || broken}</p>
        {w && (
          <>
            <section aria-labelledby="langs" className="flex flex-col gap-3">
              <h2 id="langs" className="text-lg font-bold">Languages</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <LangPicker label="Menus and reading" value={choice ?? w.uiLang} disabled={!!busy} onPick={(uiLang) => { chooseUI(uiLang); if (ready) void save({ uiLang }); }} />
                {ready && <LangPicker operation="tts" label="Listening" value={w.audioLang} disabled={!!busy} onPick={(audioLang) => void save({ audioLang })} />}
                {ready && w.contacts.filter((c) => !c.doNotCall).map((c) => (
                  <LangPicker key={c.id} label={`${c.name} speaks`} value={c.lang} disabled={!!busy} onPick={(lang) => void save({ contactId: c.id, lang })} />
                ))}
              </div>
              <p className="text-sm text-soft">Menus and key actions change language. Some explanations are in English. Native speakers haven’t checked these words yet, so tell us if one is wrong.</p>
            </section>
            <section aria-labelledby="works">
              <h2 id="works" className="mb-2 text-lg font-bold">What works here today</h2>
              <ul className="flex flex-col">
                {(Object.keys(NAMES) as Feature[]).map((f) => {
                  const c = w.features[f];
                  return (
                    <li key={f} className="flex items-baseline justify-between gap-4 border-t border-foreground/15 py-2">
                      <span>{NAMES[f]}{c.state === "off" && <span className="block text-sm text-soft">{c.why} {c.instead}</span>}</span>
                      <span className="shrink-0 text-right font-semibold">{STATE[c.state]}{c.state !== "off" && c.left !== null && <span className="block text-sm font-normal text-soft">{c.left} left today</span>}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section aria-labelledby="mine" className="flex flex-col gap-3">
              <h2 id="mine" className="text-lg font-bold">Your data</h2>
              <p>There is no account. Your board lives behind a cookie in this browser, and everything on it is deleted after {until}.
                What you add is sent to Sarvam only when you use a feature that needs it. We keep a count of what was used, with no words in it.</p>
              <div className="flex flex-wrap gap-2">
                <a className="button-line" href="/api/export">Save a summary</a>
                {ready && <button className="button-line" onClick={() => setAsking("own")}>Start my own board</button>}
                {ready && <button className="button-line" onClick={() => setAsking("delete")}>Delete everything now</button>}
              </div>
            </section>
            <section aria-labelledby="rules">
              <h2 id="rules" className="mb-1 text-lg font-bold">What it will never do</h2>
              <ul className="list-disc pl-5">
                <li>Ring anyone’s phone. Calls here happen in this browser, and you play the other person.</li>
                <li>Send a message, or put a date on the board that nobody gave.</li>
                <li>Say work is finished before you do.</li>
                <li>Ask someone again after they said no more calls.</li>
              </ul>
            </section>
          </>
        )}
      </main>
      {asking && (
        <Dialog title={asking === "delete" ? "Delete everything?" : "Start your own board?"} onClose={() => setAsking(null)}>
          <p className="mb-5">{asking === "delete" ? "Your board, files and history are deleted now. This can’t be undone."
            : "You get an empty board that follows today’s real date. The board you have now is deleted, with its files."}</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="button-line" onClick={() => setAsking(null)}>Keep my board</button>
            <button className="button" disabled={!!busy} onClick={() => void sure()}>{asking === "delete" ? "Delete it" : "Start fresh"}</button>
          </div>
          <p role="alert" className="mt-3 text-sm font-semibold empty:hidden">{problem}</p>
        </Dialog>
      )}
    </Shell>
  );
}
