"use client";
import { useId, useState, type ReactNode, type SubmitEvent } from "react";
import type { CopyKey } from "../copy";
import { Icon } from "../icons";
import { T, useWords } from "../Locale";
import { Creature, PAPERS, STRIPS, WEARS } from "./Creature";
import { say, VOICES } from "./lines";
import { HOUR, leftWords, MIN, type Item } from "./mood";
import { CROWN_AT, save, SIZES, type Saved } from "./store";
import { readWhen } from "./when";
import s from "./pet.module.css";

export type View = "home" | "dress" | "keys";
interface Props {
  canAsk: boolean;
  view: View; onView: (view: View) => void; onClose: () => void;
  saved: Saved; now: number; items: Item[]; sample: boolean; /** The board is this very page. */ here: boolean; busy: boolean; problem: string;
  /** Your own part of a chain, when someone is waiting for it. */
  you: { id: string; title: string; count: number } | null;
  onAdd: (text: string, due: number) => void; onPromise: () => void;
  onDone: (item: Item) => void; onRemove: (item: Item) => void; onBoard: (path: string) => void; onHide: () => void;
}

export function PetPanel(p: Props) {
  const { t } = useWords();
  const title = p.view === "home" ? p.saved.name : t(p.view === "dress" ? "petDress" : "petKeys");
  return (
    <div className="flex max-h-[inherit] flex-col">
      <header className="flex items-center gap-1 pt-4 ps-4 pe-2">
        {p.view !== "home" && <Small icon="arrow" label={t("petBack")} onClick={() => p.onView("home")} className="-ms-2 rotate-180" />}
        <h2 className="headline min-w-0 flex-1 truncate pt-1.5 text-2xl leading-none"><bdi>{title}</bdi></h2>
        {p.view === "home" && <>
          <Small icon="settings" label={t("petDress")} onClick={() => p.onView("dress")} />
          <Small icon="keyboard" label={t("petKeys")} onClick={() => p.onView("keys")} />
          <Small icon="minus" label={t("petHide")} onClick={p.onHide} />
        </>}
        <Small icon="close" label={useWords().msg.close} onClick={p.onClose} />
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4 [scrollbar-width:thin]">
        {p.view === "home" ? <Home {...p} /> : p.view === "dress" ? <Dress saved={p.saved} /> : <Keys />}
      </div>
    </div>
  );
}

const Small = ({ icon, label, onClick, className = "" }: { icon: "arrow" | "settings" | "keyboard" | "minus" | "close" | "check" | "trash"; label: string; onClick: () => void; className?: string }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-soft hover:bg-foreground/8 hover:text-foreground ${className}`}><Icon name={icon} /></button>
);

/** "today at 9:20 pm" */
function clock(due: number, now: number, lang: string): string {
  const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(due) - midnight(now)) / (24 * HOUR));
  const time = new Intl.DateTimeFormat(lang, { hour: "numeric", minute: "2-digit" }).format(due);
  const day = days < 2 ? new Intl.RelativeTimeFormat(lang, { numeric: "auto" }).format(days, "day") : new Intl.DateTimeFormat(lang, { weekday: "short", day: "numeric", month: "short" }).format(due);
  return `${day}, ${time}`;
}
/** What a date and time field wants: local time without a zone. */
const forField = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * MIN).toISOString().slice(0, 16);

const QUICK = [["10 min", 10 * MIN], ["30 min", 30 * MIN], ["1 ghanta", HOUR], ["3 ghante", 3 * HOUR]] as const;

function Home({ saved, now, items, sample, here, busy, problem, you, canAsk, onAdd, onPromise, onDone, onRemove, onBoard }: Props) {
  const id = useId();
  const { t, lang } = useWords();
  const [typed, setTyped] = useState("");
  const [pick, setPick] = useState<{ after: number } | { at: string } | null>(null);
  const [asked, setAsked] = useState(false);
  const found = readWhen(typed, now);
  const own = pick && "at" in pick, at = own ? Date.parse(pick.at) : NaN;
  const due = pick ? ("after" in pick ? now + pick.after : Number.isNaN(at) ? null : at) : found.due;
  const text = pick ? typed.trim() : found.text;
  const trouble: CopyKey | null = !text ? "petNoWords" : due === null ? "petNoTime" : due <= now ? "petPast" : null;

  function submit(e: SubmitEvent) {
    e.preventDefault();
    setAsked(true);
    if (trouble || due === null) return;
    onAdd(text, due);
    setTyped(""); setPick(null); setAsked(false);
  }
  return (
    <>
      <form onSubmit={submit} className="mt-2 flex flex-col gap-2.5">
        <label className="label" htmlFor={id}><T k="petWhat" /></label>
        <input id={id} autoFocus dir="auto" autoComplete="off" maxLength={80} value={typed} placeholder="Paani ka tank 20 min" aria-describedby={`${id}-when`}
          onChange={(e) => { setTyped(e.target.value); setAsked(false); }} className="field -mt-1.5" />
        <div role="group" aria-label={t("petRemind")} className="flex flex-wrap gap-1.5">
          {QUICK.map(([name, after]) => (
            <Chip key={name} on={!!pick && "after" in pick && pick.after === after} onClick={() => setPick((x) => x && "after" in x && x.after === after ? null : { after })}><span lang="hi-Latn">{name}</span></Chip>
          ))}
          <Chip on={!!own} onClick={() => setPick(own ? null : { at: forField(now + HOUR) })}><T k="petAnother" /></Chip>
        </div>
        {own && <input type="datetime-local" aria-label={t("petAnother")} min={forField(now)} value={pick.at} onChange={(e) => setPick({ at: e.target.value })} className="field" />}
        <p id={`${id}-when`} role={asked && trouble ? "alert" : undefined} className={`text-sm ${asked && trouble ? "font-semibold" : "text-soft"}`}>
          {trouble && (asked || due === null || due <= now) ? <T k={trouble === "petNoWords" && !asked ? "petNoTime" : trouble} /> : due && <><T k="petRings" /> <strong className="text-foreground"><bdi>{clock(due, now, lang)}</bdi></strong></>}
        </p>
        <button className="button w-full"><T k="petSet" /></button>
      </form>
      <button type="button" className="button-line mt-2.5 w-full" disabled={busy} onClick={onPromise}><Icon name="mic" /><span className="pt-0.5"><T k="petPromise" /></span></button>
      <p role="alert" className="mt-2 text-sm font-semibold empty:hidden">{problem}</p>

      {canAsk && <button type="button" lang="en" className="link min-h-11" onClick={() => onBoard("/board#ask-pakku")}>Ask Pakku about a task</button>}
      <h3 className="label mt-5 border-t border-line pt-4 text-soft"><T k="petList" /></h3>
      {!items.length && !you && <p className="mt-1"><T k="petEmpty" /></p>}
      <ul className="divide-y divide-line">
        {you && (
          <li className="flex items-center gap-3 py-2.5">
            <span lang="hi-Latn" className="tag bg-red! text-white!">aap</span>
            <button type="button" onClick={() => onBoard(`/board#task-${you.id}`)} className="link min-h-11 min-w-0 flex-1 text-start leading-tight"><bdi className="font-semibold">{you.title}</bdi><br /><span className="text-sm"><T k="petYou" />{you.count > 0 && <span lang="en"> · {you.count} {you.count === 1 ? "task" : "tasks"} waiting</span>}</span></button>
          </li>
        )}
        {items.slice(0, 6).map((item) => (
          <li key={item.key} className="flex items-center gap-1 py-1.5">
            <div className="min-w-0 flex-1 pt-1 leading-tight">
              <bdi className="font-semibold">{item.title}</bdi>{item.who && <span className="text-soft"> · <bdi>{item.who}</bdi></span>}
              <br /><span className="text-sm text-soft"><span lang="hi-Latn">{leftWords(item.due - now)}</span> <T k={item.due > now ? "petLeft" : "petLate"} /></span>
              {sample && item.kind === "promise" && <span className="tag ms-2 align-middle"><T k="petSample" /></span>}
            </div>
            {item.kind === "reminder" && <Small icon="trash" label={`${t("petRemove")}: ${item.title}`} onClick={() => onRemove(item)} />}
            <Small icon="check" label={`${t("petDone")}: ${item.title}`} onClick={() => onDone(item)} className="border-[1.5px] border-line text-done!" />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4">
        {!here && <button type="button" onClick={() => onBoard("/board")} className="link min-h-11"><T k="petBoard" /></button>}
        {saved.onTime > 0 && <p className="tag"><Icon name="check" size={14} className="-mt-0.5" />{saved.onTime} <T k="petOnTime" /></p>}
      </div>
    </>
  );
}

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick}
    className={`min-h-11 cursor-pointer rounded-full border-[1.5px] px-3 pt-1 text-sm font-semibold ${on ? "border-foreground bg-foreground text-on-ink" : "border-line hover:border-foreground"}`}>{children}</button>
);

function Dress({ saved }: { saved: Saved }) {
  const id = useId();
  const { t } = useWords();
  const crown = saved.onTime >= CROWN_AT;
  const swatch = (group: "strip" | "paper", key: string, name: string, colour: string) => (
    <label key={key} title={name} className="relative grid size-11 cursor-pointer place-items-center rounded-full has-checked:shadow-[inset_0_0_0_3px_var(--thread)] has-focus-visible:outline-3">
      <input type="radio" name={`${id}-${group}`} aria-label={name} checked={saved[group] === key} onChange={() => save({ [group]: key })} className="absolute inset-0 cursor-pointer opacity-0" />
      <span aria-hidden className="size-7 rounded-full border-2 border-[#14273d]" style={{ background: colour }} />
    </label>
  );
  const row = "mt-4 border-0 p-0", head = "label mb-1 text-soft";
  return (
    <>
      <label className="label mt-2 block text-soft"><T k="petName" />
        <input dir="auto" maxLength={16} defaultValue={saved.name} onChange={(e) => save({ name: e.target.value.trim() || "Pakku" })} className="field mt-1 font-normal text-foreground" /></label>
      <fieldset className={row}><legend className={head}><T k="petWear" /></legend>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(WEARS) as (keyof typeof WEARS)[]).map((w) => {
            const locked = w === "crown" && !crown;
            return (
              <label key={w} className={`relative rounded-control border-[1.5px] px-2 pt-2 pb-1 text-center text-xs font-semibold has-checked:border-foreground has-checked:bg-paper-2 has-focus-visible:outline-3 ${locked ? "opacity-55" : "cursor-pointer"} border-line`}>
                <input type="radio" name={`${id}-wear`} disabled={locked} checked={saved.wear === w} onChange={() => save({ wear: w })} className="absolute inset-0 cursor-pointer opacity-0" />
                <span className="mx-auto block w-14"><Creature mood="happy" label="" strip={saved.strip} paper={saved.paper} wear={w} calm /></span>{WEARS[w]}
              </label>
            );
          })}
        </div>
        {!crown && <p className="mt-1.5 text-sm text-soft"><T k="petCrown" /> {saved.onTime}</p>}
      </fieldset>
      <fieldset className={row}><legend className={head}><T k="petStrip" /></legend><div className="flex flex-wrap">{Object.entries(STRIPS).map(([k, [name, colour]]) => swatch("strip", k, name, colour))}</div></fieldset>
      <fieldset className={row}><legend className={head}><T k="petPaper" /></legend><div className="flex flex-wrap">{Object.entries(PAPERS).map(([k, [name, colour]]) => swatch("paper", k, name, colour))}</div></fieldset>
      <fieldset className={row}><legend className={head}><T k="petTalk" /></legend>
        {(Object.keys(VOICES) as (keyof typeof VOICES)[]).map((v) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="radio" name={`${id}-voice`} className="check" checked={saved.voice === v} onChange={() => save({ voice: v })} />
            <span className="pt-1 leading-tight"><strong>{VOICES[v].name}</strong> <span lang="hi-Latn" className="text-sm text-soft">“{say(v, "boop", {}, () => 0)}”</span></span>
          </label>
        ))}
      </fieldset>
      <fieldset className={row}><legend className={head}><T k="petSize" /></legend>
        <div className="flex gap-1.5">{(Object.keys(SIZES) as (keyof typeof SIZES)[]).map((z) => <Chip key={z} on={saved.size === z} onClick={() => save({ size: z })}><T k={z === "small" ? "petSmall" : z === "medium" ? "petMedium" : "petLarge"} /></Chip>)}</div></fieldset>
      <div className="mt-3">
        {([["sound", "petSound"], ["roam", "petRoam"]] as const).map(([key, name]) => (
          <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="check" checked={saved[key]} onChange={(e) => save({ [key]: e.target.checked })} aria-label={t(name)} /><span className="pt-1"><T k={name} /></span></label>
        ))}
      </div>
    </>
  );
}

export const KEYS = [["N", "⌃⌥⌘K", "petKeyAdd"], ["D", "⌃⌥⌘D", "petKeyDone"], ["S", "⌃⌥⌘S", "petKeySnooze"], ["P", "⌃⌥⌘P", "petKeyPlay"], ["Z", "⌃⌥⌘Z", "petKeySleep"], ["H", "⌃⌥⌘H", "petKeyHide"], ["Esc", "", "petKeyClose"]] as const;
export function Keys() {
  return (
    <table className="mt-2 w-full border-collapse text-start">
      <thead><tr className="align-bottom text-sm text-soft"><td className="w-[46%]" /><th className="px-2 pb-1 text-start font-semibold"><T k="petKeysHere" /></th><th className="pb-1 text-start font-semibold"><T k="petKeysMac" /></th></tr></thead>
      <tbody>{KEYS.map(([here, mac, what]) => (
        <tr key={here} className="border-t border-line"><th scope="row" className="py-2.5 pe-2 text-start leading-tight font-normal"><T k={what} /></th>
          <td className="px-2"><kbd className={s.key}>{here}</kbd></td><td className="whitespace-nowrap">{mac && <kbd className={s.key}>{mac}</kbd>}</td></tr>
      ))}</tbody>
    </table>
  );
}
