"use client";
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Feature, Workspace } from "@/contracts/extras";
import { useAccount } from "./account";
import { AccountPart } from "./AccountPart";
import { api } from "./api";
import { Dialog } from "./Dialog";
import { useAttempt, useLoaded } from "./hooks";
import { Icon, type IconName } from "./icons";
import { chooseUI, T, useChoice } from "./Locale";
import type { CopyKey } from "./copy";
import { setMotion, setTheme, useMotion, useTheme, type Motion, type Theme } from "./use-look";
import { htmlLanguage } from "./messages";
import { LangPicker } from "./LangPicker";
import { save, useSaved } from "./pet/store";
import { Shell } from "./Shell";
import { HELP, type Why } from "./stuck-store";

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
  const account = useAccount();
  const signedIn = !!account?.user;
  const save = (body: object) => attempt("Saving…", async () => setData(await api<Workspace>("/api/workspace", body)));
  const sure = () => attempt("One moment…", async () => {
    if (asking === "delete") { await api("/api/session", undefined, "DELETE"); router.push("/"); }
    else { await api("/api/session", { kind: "own", replace: true }); router.push("/board"); }
  });
  const choice = useChoice();
  const ready = w?.features.document.why !== "This isn't set up here yet."; // both need the new tables
  const until = w && new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(w.expiresAt)).replace(/,? at |, (?=\d{2}:)/, " ");
  return (
    <Shell here="help" workspace={w}>
      <main className="mx-auto flex w-full max-w-5xl flex-col lg:pt-4">
        <h1 className="title mb-4 lg:mb-8">Settings and help</h1>
        {!w && !broken && <p role="status" className="text-soft">Opening…</p>}
        <p role="alert" className="font-semibold empty:hidden">{problem || broken}</p>
        {w && (
          <>
            <Part id="langs" name="Languages">
              <div className="grid gap-3 sm:grid-cols-2">
                <LangPicker label="Menus and reading" value={choice ?? w.uiLang} disabled={!!busy} onPick={(uiLang) => { chooseUI(uiLang); if (ready) void save({ uiLang }); }} />
                {ready && <LangPicker operation="tts" label="Listening" value={w.audioLang} disabled={!!busy} onPick={(audioLang) => void save({ audioLang })} />}
                {ready && w.contacts.filter((c) => !c.doNotCall).map((c) => (
                  <LangPicker key={c.id} label={`${c.name} speaks`} value={c.lang} disabled={!!busy} onPick={(lang) => void save({ contactId: c.id, lang })} />
                ))}
              </div>
              <p className="text-sm text-soft">Everything on the screen changes language. Sarvam translated it, and native speakers haven’t checked these words yet, so tell us if one is wrong. What people really said stays in their own words.</p>
            </Part>
            <Looks />
            <Part id="works" name="What works here today">
              <Link href="/pipeline" className="link font-semibold">Explore how Kal Pakka uses Sarvam</Link>
              <ul className="-mt-2 flex flex-col">
                {(Object.keys(NAMES) as Feature[]).map((f) => {
                  const c = w.features[f];
                  return (
                    <li key={f} className="flex items-baseline justify-between gap-4 border-b border-line pt-3 pb-2 last:border-0">
                      <span>{NAMES[f]}{c.state === "off" && <span className="block text-sm text-soft">{c.why} {c.instead}</span>}</span>
                      <span className="shrink-0 text-end font-semibold"><span className={`tag ${c.state === "live" ? "bg-paper! text-done" : c.state === "off" ? "text-soft" : ""}`}>{STATE[c.state]}</span>{c.state !== "off" && c.left !== null && <span className="block text-sm font-normal text-soft">{c.left} left today</span>}</span>
                    </li>
                  );
                })}
              </ul>
            </Part>
            {account && <AccountPart account={account} part={(body) => <Part id="account" name={<T k="accountTitle" />}>{body}</Part>} />}
            <Helped />
            <Part id="mine" name="Your data">
              <p>{signedIn ? "Your board is saved to your account, and stays until you delete it."
                : <>{account?.enabled ? "You’re not signed in." : "There is no account."} Your board lives behind a cookie in this browser, and everything on it is deleted after {until}.</>}
                {" "}What you add is sent to Sarvam only when you use a feature that needs it. We keep a count of what was used, with no words in it.</p>
              <div className="flex flex-wrap gap-2.5">
                <a className="button-line" href="/api/export">Save a summary</a>
                {ready && !signedIn && <button className="button-line" onClick={() => setAsking("own")}>Start my own board</button>}
                {ready && !signedIn && <button className="button-line" onClick={() => setAsking("delete")}>Delete everything now</button>}
              </div>
            </Part>
            <Part id="rules" name="What it will never do">
              <ul className="flex list-disc flex-col gap-1.5 ps-5 marker:text-thread-ink">
                <li>Ring anyone’s phone. Calls here happen in this browser, and you play the other person.</li>
                <li>Message anyone but you, or put a date on the board that nobody gave. The Telegram bot, if you connect it, writes only to your own chat.</li>
                <li>Say work is finished before you do.</li>
                <li>Ask someone again after they said no more calls.</li>
              </ul>
            </Part>
          </>
        )}
      </main>
      {asking && (
        <Dialog title={asking === "delete" ? "Delete everything?" : "Start your own board?"} onClose={() => setAsking(null)}>
          <p className="mb-5">{asking === "delete" ? "Your board, files and history are deleted now. This can’t be undone."
            : "You get an empty board that follows today’s real date. The board you have now is deleted, with its files."}</p>
          <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
            <button className="button-line" onClick={() => setAsking(null)}>Keep my board</button>
            <button className="button" disabled={!!busy} onClick={() => void sure()}>{asking === "delete" ? "Delete it" : "Start fresh"}</button>
          </div>
          <p role="alert" className="mt-3 text-sm font-semibold empty:hidden">{problem}</p>
        </Dialog>
      )}
    </Shell>
  );
}

/** What you said helped you answer. Shown once there is something to forget. */
function Helped() {
  const saved = useSaved();
  const [gone, setGone] = useState(false);
  const list = (Object.keys(HELP) as Why[]).filter((w) => saved?.helped[w]);
  if (!list.length && !gone) return null;
  return (
    <Part id="helped" name={<T k="helpedTitle" />}>
      {list.length > 0 ? <>
        <ul lang="hi-Latn">{list.map((w) => <li key={w}>{HELP[w]} · {saved!.helped[w]}</li>)}</ul>
        <button className="button-line self-start" onClick={() => { save({ helped: {} }); setGone(true); }}><T k="helpedReset" /></button>
      </> : <p role="status"><T k="helpedGone" /></p>}
    </Part>
  );
}

/** A heading on the left, and what it's about on the right. */
const Part = ({ id, name, children }: { id: string; name: ReactNode; children: ReactNode }) => (
  <section aria-labelledby={id} className="grid gap-x-12 gap-y-4 border-t border-line py-8 md:grid-cols-[15rem_minmax(0,1fr)]">
    <h2 id={id} className="headline text-2xl">{name}</h2>
    <div className="flex min-w-0 flex-col gap-4">{children}</div>
  </section>
);

const THEMES = [["system", "auto", "themeAuto"], ["light", "sun", "themeLight"], ["dark", "moon", "themeDark"]] as const;
const MOTIONS = [["on", "play", "motionOn"], ["still", "still", "motionOff"]] as const;
/** Light, dark, and whether things move. It changes at once. */
function Looks() {
  const theme = useTheme(), motion = useMotion();
  return (
    <Part id="looks" name={<T k="look" />}>
      <Choices<Theme> name="theme" options={THEMES} value={theme} onPick={setTheme} />
      <Choices<Motion> name="motion" options={MOTIONS} value={motion} onPick={setMotion} />
      <p className="text-sm text-soft"><T k="lookNote" /></p>
    </Part>
  );
}
const Choices = <V extends string>({ name, options, value, onPick }: {
  name: CopyKey; options: readonly (readonly [V, IconName, CopyKey])[]; value: V; onPick: (v: V) => void;
}) => (
  <fieldset>
    <legend className="mb-1.5 text-sm font-semibold"><T k={name} /></legend>
    <div className="flex flex-wrap gap-2.5">
      {options.map(([v, icon, label]) => (
        <label key={v} className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border-[1.5px] px-4 pt-1 font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${value === v
          ? "border-foreground bg-foreground text-on-ink" : "border-line bg-paper hover:border-foreground"}`}>
          <input type="radio" name={name} className="sr-only" checked={value === v} onChange={() => onPick(v)} /><Icon name={icon} size={19} className="-mt-1" /><span><T k={label} /></span>
        </label>
      ))}
    </div>
  </fieldset>
);
