"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAccount } from "../account";
import type { CopyKey } from "../copy";
import { Icon } from "../icons";
import { T, useWords } from "../Locale";
import { CODE, Shell } from "../Shell";
import { useCalm } from "../use-look";
import { Creature } from "./Creature";
import type { Mood } from "./mood";
import { Pet } from "./Pet";
import { Keys } from "./PetPanel";
import { save, useSaved } from "./store";

type Floating = { requestWindow: (size: { width: number; height: number }) => Promise<Window> };
const floating = () => (window as { documentPictureInPicture?: Floating }).documentPictureInPicture;

const FEELS: [Mood, string, CopyKey, boolean?][] = [
  ["happy", "2 din", "petF1"], ["alert", "3 ghante", "petF2"], ["nervous", "15 min", "petF3"], ["panic", "42 sec", "petF4"], ["late", "Ho gaya?", "petF5"], ["party", "Ho gaya!", "petF6"], ["alert", "Aap", "petF7", true],
];

export function PetPage() {
  const { t } = useWords();
  const saved = useSaved();
  const signedIn = !!useAccount()?.user;
  const calm = useCalm();
  const canFloat = useSyncExternalStore(() => () => {}, () => !!floating(), () => false);
  const [out, setOut] = useState(false);
  const [round, setRound] = useState(0);
  const small = useRef<Window | null>(null);
  useEffect(() => () => small.current?.close(), []);

  function tryOne() {
    const from = Date.now();
    save((x) => ({ hidden: false, reminders: [...x.reminders.filter((r) => !r.id.startsWith("try-")), { id: `try-${from}`, text: t("petTryText"), from, due: from + 60_000 }] }));
  }
  async function float() {
    const win = await floating()?.requestWindow({ width: 400, height: 640 }).catch(() => null);
    if (!win) return;
    small.current = win;
    const frame = win.document.createElement("iframe");
    frame.src = "/pet/desk";
    frame.title = "Pakku";
    frame.allow = "microphone; autoplay";
    frame.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0";
    win.document.title = "Pakku";
    win.document.body.style.cssText = `margin:0;background:${getComputedStyle(document.documentElement).getPropertyValue("--wall")}`;
    win.document.body.append(frame);
    win.addEventListener("pagehide", () => { setOut(false); setRound((n) => n + 1); });
    setOut(true);
  }

  return (
    <Shell here="pet" workspace={null}>
      <main className="flex flex-1 flex-col gap-14 pb-40">
        <header className="flex max-w-3xl flex-col items-start gap-5">
          <h1 className="title"><T k="petTitle" /></h1>
          <p className="max-w-[60ch] text-lg"><T k="petIntro" /></p>
          <div className="flex flex-wrap gap-3">
            <button className="button" onClick={tryOne}><Icon name="clock" /><span><T k="petTry" /></span></button>
            {canFloat && <button className="button-line" disabled={out} onClick={() => void float()}><Icon name="share" /><span><T k="petPop" /></span></button>}
          </div>
          <div className="flex flex-col gap-1 text-sm text-soft">
            {canFloat && <p role="status"><T k={out ? "petPopped" : "petPopNote"} /></p>}
            <p><T k={signedIn ? "petSaved" : "petPrivate"} /></p>
          </div>
        </header>

        <section aria-labelledby="feels">
          <h2 id="feels" className="headline text-3xl"><T k="petFeels" /></h2>
          <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 min-[30rem]:grid-cols-3 md:grid-cols-4 xl:grid-cols-7">
            {FEELS.map(([mood, label, words, you]) => (
              <li key={words} className="text-center">
                <span className="mx-auto block w-32 max-w-full"><Creature mood={mood} label={label} strip={saved?.strip ?? "ink"} paper={saved?.paper ?? "cream"} wear={saved?.wear ?? "none"} you={you} calm={calm} /></span>
                <span className="mt-2 block font-semibold"><T k={words} /></span>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-2">
          <section aria-labelledby="mac" className="min-w-0">
            <h2 id="mac" className="headline text-3xl"><T k="petMac" /></h2>
            <p className="mt-3 max-w-[52ch]"><T k="petMacText" /></p>
            <pre dir="ltr" className="sheet mt-4 px-4 pt-4 pb-3 text-sm whitespace-pre-wrap"><code>{`git clone ${CODE}\ncd Sarvam_Hackathon\n./mac/build.sh`}</code></pre>
            <a href={`${CODE}/tree/main/mac`} className="link mt-3 inline-block py-2"><T k="petMacHow" /></a>
          </section>
          <section aria-labelledby="keys" className="min-w-0">
            <h2 id="keys" className="headline text-3xl"><T k="petKeys" /></h2>
            <Keys />
          </section>
        </div>
      </main>
      {!out && <Pet key={round} roams />}
    </Shell>
  );
}
