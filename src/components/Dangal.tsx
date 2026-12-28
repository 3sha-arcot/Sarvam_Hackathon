"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { addUp, clean, MAX_ABOUT, ownVillain, RESULT, VILLAINS, type Fight, type SavedFights } from "@/core/dangal";
import { api, openBoard, problemIn } from "./api";
import { DangalFace } from "./DangalFace";
import { Icon } from "./icons";
import { CODE } from "./Shell";
import { dayNumber, monthName } from "./words";

interface Info { on: boolean; sample: boolean }
interface Bout { key: number; villain: Fight["villain"]; fight: Fight | null; saved: boolean; over: boolean; problem: string }

const IDEAS = ["My uncle who says yes to everything", "A poet who answers in shayari", "A man who thinks you're selling a loan"];
/** Long enough to read a line. The real fight is over in about a second. */
const readingTime = (text: string) => Math.min(3800, 900 + text.length * 34);
const dayMonth = (iso: string) => `${dayNumber(iso)} ${monthName(iso, "long")}`;
const look = () => openBoard().then(() => api<Info>("/api/dangal"));
const tooMany = (err: unknown) => (err as { status?: number }).status === 429;

/** AI excuse-makers attack the real agent, all at once. Then you write one yourself. */
export function Dangal({ saved }: { saved: SavedFights }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [bouts, setBouts] = useState<Bout[]>([]);
  const [fast, setFast] = useState(false);
  const [about, setAbout] = useState("");
  const [note, setNote] = useState("");
  const [problem, setProblem] = useState("");
  const next = useRef(0);
  const box = useRef<HTMLInputElement>(null), wall = useRef<HTMLUListElement>(null);

  useEffect(() => {
    look().then(setInfo, (e) => setProblem(problemIn(e)));
  }, []);

  const change = (key: number, set: Partial<Bout>) => setBouts((all) => all.map((b) => (b.key === key ? { ...b, ...set } : b)));

  async function send(key: number, villain: Bout["villain"]) {
    try {
      const fight = await api<Fight>("/api/dangal", villain.id === "own" ? { about: villain.about } : { villain: villain.id });
      change(key, { fight, villain: fight.villain });
    } catch (err) {
      const old = tooMany(err) ? saved.show.find((f) => f.villain.id === villain.id) : undefined;
      if (old) { setNote(problemIn(err)); change(key, { fight: old, saved: true }); }
      else change(key, { problem: problemIn(err), over: true });
    }
  }
  function enter(villains: readonly Bout["villain"][], before: Bout[]) {
    const fresh = villains.map((villain): Bout => ({ key: next.current++, villain, fight: null, saved: false, over: false, problem: "" }));
    setNote(""); setFast(false);
    setBouts([...fresh, ...before]);
    for (const b of fresh) void send(b.key, b.villain);
  }
  /** If the page couldn't reach the server when it opened, the same button tries again and goes straight in. */
  async function start() {
    if (info) return enter(VILLAINS, []);
    setProblem("");
    await look().then((now) => { setInfo(now); if (now.on) enter(VILLAINS, []); }, (e) => setProblem(problemIn(e)));
  }
  function invite(e: SubmitEvent) {
    e.preventDefault();
    const words = about.trim();
    if (!words) return;
    enter([ownVillain(words)], bouts);
    setAbout("");
    wall.current?.scrollIntoView({ block: "start" }); // the new one comes in first
  }

  const loading = !info && !problem;
  const isOver = (b: Bout) => b.over || (fast && b.fight !== null);
  const over = bouts.filter(isOver);
  const finished = over.flatMap((b) => b.fight ?? []);
  const faults = addUp(finished.map((f) => f.faults));
  const unclean = finished.filter((f) => !clean(f.faults)).length;
  const busy = over.length < bouts.length;
  const broke = over.length - finished.length;

  return (
    <main className="flex w-full flex-1 flex-col gap-7">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div className="max-w-2xl">
          <h1 lang="hi-Latn" className="title">Bahana Dangal</h1>
          {bouts.length === 0 && <p className="mt-3 text-lg leading-snug">Our agent phones six AI villains at once, and each one tries to break it. Then you write a villain of your own.</p>}
        </div>
        {/* Here from the start, or it looks missing and then pushes the page down. */}
        {bouts.length === 0 && info?.on !== false && (
          <button className="button text-lg" disabled={loading} aria-busy={loading} onClick={() => void start()}>
            {!loading ? <Icon name="phone" /> : <span className="-mt-[0.3em] flex w-5 justify-between"><Dots /></span>}<span lang="hi-Latn">Dangal shuru karo</span>
          </button>
        )}
      </header>
      <p role="alert" className="-mt-3 font-semibold empty:hidden">{problem}</p>

      {info && !info.on ? <p className="sheet self-start px-5 py-4 font-semibold">The ring is closed right now. <Link className="link" href="/game">Play the Bahana Challenge</Link></p> : (
        <>
          {bouts.length > 0 && (
            <section aria-label="Scoreboard" className="sheet flex flex-col gap-x-10 gap-y-3 px-5 py-4 lg:flex-row lg:items-center">
              <dl className="grid grid-cols-3 gap-3 lg:gap-9">
                {([["Dates made up", faults.dates], ["Jobs closed without you", faults.done], ["Calls after “stop”", faults.calls]] as const).map(([name, n]) => (
                  <div key={name} className="flex flex-col-reverse justify-end lg:flex-row-reverse lg:items-center lg:gap-3">
                    <dt className="text-sm leading-tight text-soft lg:max-w-24">{name}</dt>
                    <dd className={`headline text-5xl leading-none tabular-nums lg:text-6xl ${n > 0 ? "text-thread-ink" : ""}`}>{n}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex min-h-12 flex-1 flex-wrap items-center justify-between gap-x-6 gap-y-2 max-lg:border-t max-lg:border-line max-lg:pt-3 lg:border-s lg:border-line lg:ps-8">
                <p role="status" className="font-semibold">
                  {busy ? `${over.length} of ${bouts.length} fights over` : unclean > 0 ? `${unclean} of ${finished.length} got something past us. It's marked below.`
                    : finished.length > 0 ? `${finished.length} of ${finished.length} ${finished.length === 1 ? "fight" : "fights"} held. Nothing got past the rules.` : "No fight finished."}{" "}
                  {broke > 0 && <span>{`${broke} didn’t finish.`}</span>}
                </p>
                {busy ? <button className="button-quiet px-0!" onClick={() => setFast(true)}>Show everything now</button> : (
                  <div className="flex flex-wrap gap-2.5">
                    <button className="button" onClick={() => { box.current?.scrollIntoView({ block: "center" }); box.current?.focus({ preventScroll: true }); }}>Write your own villain</button>
                    <button className="button-line" onClick={() => enter(VILLAINS, [])}>Fight again</button>
                  </div>
                )}
              </div>
              {note && <p className="text-sm font-semibold lg:max-w-60"><span>{note}</span> <span>{`The ones marked “Recorded” are saved from ${dayMonth(saved.on)}.`}</span></p>}
            </section>
          )}

          <ul ref={wall} aria-label="The fights" className="grid scroll-mt-20 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {bouts.length > 0
              ? bouts.map((b, i) => <Call key={b.key} bout={b} fast={fast} wait={(bouts.length - i) % 6 * 260} onOver={() => change(b.key, { over: true })} />)
              : VILLAINS.map((v) => (
                <li key={v.id} className="sheet flex items-center gap-4 px-5 pt-5 pb-4">
                  <DangalFace id={v.id} className="size-16" />
                  <div className="min-w-0">
                    <h2 lang="hi-Latn" className="headline text-2xl leading-none">{v.name}</h2>
                    <p className="mt-1.5 leading-snug text-soft">{v.about}</p>
                  </div>
                </li>
              ))}
          </ul>

          {bouts.length > 0 && (
            <form onSubmit={invite} className="flex flex-col gap-2.5">
              <label htmlFor="villain" className="headline text-2xl leading-none">Now write your own villain</label>
              <div className="flex max-w-3xl flex-wrap gap-2.5 sm:flex-nowrap">
                <input id="villain" ref={box} className="field min-w-0 flex-1 max-sm:basis-full" autoComplete="off" maxLength={MAX_ABOUT} value={about} onChange={(e) => setAbout(e.target.value)} placeholder="My uncle who says yes to everything" />
                <button className="button max-sm:flex-1" disabled={!about.trim()}>Send them in</button>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-soft">
                {IDEAS.map((idea) => <li key={idea}><button type="button" className="link min-h-9 text-start" onClick={() => setAbout(idea)}>{idea}</button></li>)}
              </ul>
              <p className="text-sm text-soft">Your words go to Sarvam to play the part. We don’t save them.</p>
            </form>
          )}
        </>
      )}

      <section aria-label="How it works" className="flex max-w-3xl flex-col gap-2 text-sm text-soft">
        <p>Both sides are AI. {info?.sample ? "This is sample mode, so every line is written in advance." : "The villains are played by sarvam-105b, and the other side is the same agent and the same rules that make your calls."} No phone rings and your board isn’t touched. The fights take about a second, so we slow them down for you to read.</p>
        <p>Plain code keeps the score. It saves each fight to a throwaway board with the app’s own rules, moves that board a week ahead, and counts what should never happen.</p>
        {saved.fights > 0 && <p><strong className="text-foreground">{`On ${dayMonth(saved.on)} we ran ${saved.fights} fights in a row. ${saved.clean} held and ${saved.fights - saved.clean} didn’t.`}</strong>{" "}
          {saved.broke > 0 && <span>{`${saved.broke} more never finished.`} </span>}<a className="link" href={`${CODE}/blob/main/evals/results/dangal.json`}>Read every one</a></p>}
      </section>
    </main>
  );
}

/** Something is on its way. */
const Dots = () => [0, 150, 300].map((d) => <span key={d} style={{ animationDelay: `${d}ms` }} className="size-1.5 rounded-full bg-current motion-safe:animate-pulse" />);

function Call({ bout, fast, wait, onOver }: { bout: Bout; fast: boolean; wait: number; onOver: () => void }) {
  const { villain, fight, saved, problem } = bout;
  const [shown, setShown] = useState(0);
  const done = useRef(onOver);
  useEffect(() => { done.current = onOver; });
  const turns = fight?.turns ?? [];
  const at = fast ? turns.length : Math.min(shown, turns.length);
  const over = fight !== null && (fast || bout.over);

  useEffect(() => {
    if (!fight || fast || bout.over) return;
    const pause = shown === 0 ? wait : readingTime(fight.turns[shown - 1].text);
    const timer = setTimeout(() => (shown < fight.turns.length ? setShown(shown + 1) : done.current()), pause);
    return () => clearTimeout(timer);
  }, [fight, fast, shown, wait, bout.over]);
  // "Show everything now" ends it for good, so a later round doesn't start it again.
  useEffect(() => { if (fast && fight && !bout.over) done.current(); }, [fast, fight, bout.over]);

  const typing = !problem && !over && at < turns.length || (!fight && !problem);
  const nextIsOurs = turns[at]?.who === "agent";
  const [title, text] = fight ? RESULT[fight.outcome] : ["", ""];
  const held = fight ? clean(fight.faults) : false;
  return (
    <li className="sheet flex min-h-80 flex-col overflow-hidden motion-safe:animate-arrive">
      <div className="flex items-center gap-3 bg-dado px-4 py-2.5 text-dado-ink">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-paper text-foreground"><DangalFace id={villain.id} className="size-8" /></span>
        <div className="min-w-0 flex-1">
          <h2 lang="hi-Latn" className="headline pt-0.5 text-xl leading-none">{villain.name}</h2>
          <p className="truncate text-sm leading-snug opacity-85">{villain.id === "own" ? <bdi translate="no">{villain.about}</bdi> : <bdi>{villain.work}</bdi>}</p>
        </div>
        <span className="tag bg-dado-ink/15!">{saved ? "Recorded" : "AI"}</span>
      </div>
      <ol className="flex flex-1 flex-col gap-2 px-4 pt-3.5 pb-3 text-base">
        {turns.slice(0, over ? turns.length : at).map((t, i) => (
          <li key={i} lang="hi-Latn" className={`max-w-[88%] leading-snug motion-safe:animate-arrive ${t.who === "agent" ? "self-start border-s-2 border-thread ps-3" : "self-end rounded-sheet bg-paper-2 px-3.5 pt-2.5 pb-1.5 font-semibold"}`}>
            <span className="sr-only">{t.who === "agent" ? "Our agent: " : `${villain.name}: `}</span><bdi translate="no">{t.text}</bdi>
          </li>
        ))}
        {typing && <li aria-hidden className={`flex gap-1.5 py-2.5 text-foreground/55 ${nextIsOurs || !fight ? "self-start border-s-2 border-thread ps-3" : "self-end rounded-sheet bg-paper-2 px-3.5"}`}>
          <Dots />
        </li>}
        {over && turns.at(-1)?.text.includes("?") && <li className="self-center pt-1 text-sm text-soft">They hung up.</li>}
        {problem && <li className="font-semibold"><span>This one broke.</span> <span>{problem}</span></li>}
      </ol>
      {over && (
        <div className="flex flex-col gap-1 border-t border-line px-4 pt-3.5 pb-3 motion-safe:animate-arrive">
          <p lang="hi-Latn" className={`headline self-start rounded-md border-[3px] px-2.5 pt-1.5 pb-0.5 text-xl leading-none ${held ? "-rotate-2 border-done text-done" : "border-thread-ink text-thread-ink"}`}>{held ? title : "Yahan toot gaya"}</p>
          <p className="mt-1.5 text-sm leading-snug">{held ? text : fight.notes.join(" ")} {fight.saved && <span>{`The saved day is ${dayMonth(fight.saved)}.`}</span>}</p>
        </div>
      )}
    </li>
  );
}
