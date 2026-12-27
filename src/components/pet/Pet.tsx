"use client";
import { impacts } from "@/core/impact";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { AppState, TaskDraft } from "@/contracts/types";
import { AddPromise } from "../AddPromise";
import { api, problemIn } from "../api";
import { useWorkspace } from "../hooks";
import { Icon } from "../icons";
import { T, useWords } from "../Locale";
import { useCalm } from "../use-look";
import { Creature, STRIPS } from "./Creature";
import { say, type Moment } from "./lines";
import { bedAfter, byTime, canSnooze, HOUR, isNight, leftWords, MIN, moodFor, popsFor, popsPassed, promisesOn, remindersAsItems, restFor, snoozed, type Item, type Mood } from "./mood";
import { PetPanel, type View } from "./PetPanel";
import { FROM_MAC, onMac, tell, type FromMac } from "./shell";
import { play } from "./sounds";
import { usePetSync } from "./sync";
import { askWhy } from "../stuck-store";
import { CROWN_AT, FIRST, read, save, SIZES, useAnswered, useSaved, type Place, type Saved, type Spot } from "./store";
import s from "./pet.module.css";

interface Props {
  /** Alone in its own small window: the Mac app, or the one that floats over other windows. */
  desk?: boolean;
  roams?: boolean;
  /** The board this page already shows. Without it, the pet reads the board by itself. */
  board?: { state: AppState | null; set: (state: AppState) => void; add: () => void };
}
interface Bubble { text: string; ask?: Item; undo?: () => void; path?: string; since?: number }
const TALL = 208 / 200, PANEL = 348, BUBBLE = 292, REFRESH = 2 * MIN;

/** Pakku, a calendar page that worries for you. Nothing it does by itself changes your board. */
export function Pet(props: Props) {
  const saved = useSaved();
  return saved && <Living {...props} saved={saved} />;
}

function Living({ desk = false, roams = false, board, saved }: Props & { saved: Saved }) {
  const { t } = useWords();
  const router = useRouter();
  const calm = useCalm();
  usePetSync();
  const [mac] = useState(onMac);
  const [now, setNow] = useState(() => Date.now());
  const [mine, setMine] = useState<AppState | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [flash, setFlash] = useState<{ mood: Mood; label: string } | null>(null);
  const [scraps, setScraps] = useState(0);
  const [grabbed, setGrabbed] = useState(false);
  const [walking, setWalking] = useState(false);
  const [touched, setTouched] = useState(now); // when someone last had anything to do with it
  const [sent, setSent] = useState<number | null>(null); // when you sent it to bed
  const [macPinned, setMacPinned] = useState(false);
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [workspace] = useWorkspace(adding);
  const [room, setRoom] = useState(() => ({ w: window.innerWidth, h: window.innerHeight })); // without the phone's tab bar
  const layer = useRef<HTMLElement>(null), spot = useRef<HTMLDivElement>(null), body = useRef<HTMLButtonElement>(null);
  const timers = useRef({ quiet: 0, flash: 0, scraps: 0, walk: 0 });

  const state = board ? board.state : mine;
  const setState = board ? board.set : setMine;
  useAnswered(state?.tasks);
  const items = byTime([...remindersAsItems(saved.reminders), ...promisesOn(state, now)]);
  const priority = state && impacts(state.tasks, state.today).find(item => item.yours && item.kind === "root");
  const waiting = state?.tasks.find(x => x.id === priority?.rootId && !x.answer)
    ?? state?.tasks.find(x => x.owner === "you" && x.status === "open" && !x.answer) ?? null;
  // Something long past stays on the list, but the pet doesn't cry about it all day.
  const top = items.find((i) => now - i.due < (i.kind === "reminder" ? 2 : 6) * HOUR);
  /** A reminder about a question that is still open on this board. */
  const toAnswer = (i: Item) => i.kind === "reminder" && !!state?.tasks.some((x) => x.id === i.taskId && x.status === "open");
  const width = SIZES[saved.size], height = width * TALL;
  const place: Place = board ? "board" : desk ? "desk" : "page", narrow = room.w < 640;
  const at = saved.spots[place] ?? (narrow ? FIRST.board : FIRST[place]); // on a phone it starts on the floor, out of the way
  const move = (to: Spot) => save((x) => ({ spots: { ...x.spots, [place]: to } }));
  const hidden = saved.hidden && !mac;
  const pinned = mac ? macPinned : at.up > 0 && !hidden;

  const timeLeft = top ? leftWords(top.due, now) : "";
  const feeling: Mood = top ? moodFor(top, now) : "happy";
  const base: Mood = feeling !== "happy" ? feeling : waiting ? "alert" : isNight(now) && !view && !bubble ? "asleep" : "happy";
  const urgent = feeling === "nervous" || feeling === "panic" || feeling === "late";
  const engaged = !!view || !!bubble || !!flash || grabbed || adding || hidden;
  // By itself it stays up while something is close or someone waits for you. Sent to bed, it sleeps until it has to speak.
  const bed = engaged || walking ? null : sent !== null ? bedAfter(now - sent) : urgent || waiting ? null : restFor(now - touched, isNight(now));
  const mood: Mood = grabbed ? "hanging" : flash?.mood ?? (bed === "making" ? "sleepy" : bed ? "asleep" : base);
  const isYou = !!waiting && !urgent && !flash && !grabbed;
  const today = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric" }).format(now);
  const label = grabbed ? "Arre!" : flash?.label || (isYou ? "Aap" : top ? (top.due > now ? timeLeft : "Ho gaya?") : today);

  // --- What it says and how it looks for a moment
  const stir = () => { setTouched(Date.now()); setSent(null); };
  /** A question waits for its answer, unless the board beside it asks the same thing. */
  function speak(next: Bubble | null, ms = !next?.ask ? 5200 : board && next.ask.kind === "promise" ? 12_000 : 0) {
    clearTimeout(timers.current.quiet);
    stir();
    setBubble(next && { ...next, since: Date.now() });
    if (next && ms) timers.current.quiet = window.setTimeout(() => setBubble(null), ms);
  }
  const line = (moment: Moment, item?: Pick<Item, "title" | "due">, at?: number) => say(saved.voice, moment,
    { name: saved.name, title: item?.title, left: item && leftWords(item.due, at ?? Date.now()), who: "Kisi ko" }, Math.random, bubble?.text);
  function feel(next: Mood, words: string, ms: number) {
    clearTimeout(timers.current.flash);
    stir();
    setFlash({ mood: next, label: words });
    timers.current.flash = window.setTimeout(() => setFlash(null), ms);
  }
  const sound = (name: Parameters<typeof play>[0]) => { if (saved.sound) play(name); };
  const squish = (deep = 1) => { if (!calm) body.current?.animate({ transform: ["scale(1)", `scale(${1 + 0.14 * deep}, ${1 - 0.17 * deep})`, `scale(${1 - 0.06 * deep}, ${1 + 0.08 * deep})`, "scale(1)"] }, { duration: 420, easing: "ease-out" }); };

  function tickle() {
    const asleep = mood === "asleep" || mood === "sleepy";
    squish(); sound("boop");
    feel(asleep ? "alert" : "loved", asleep ? "Hmm?" : "Hehe", 1700);
    if (!view) speak({ text: line(asleep ? "wake" : "boop") });
  }
  function open() {
    if (saved.hidden) save({ hidden: false });
    tell({ do: "show" });
    squish(); sound("boop"); feel("loved", "Haan ji?", 1200);
    if (!saved.met) save({ met: true });
    speak(null); setProblem(""); setView("home");
  }
  /** Off to bed, or up again if it's already there. */
  function sleep() {
    if (bed) return tickle();
    const at = Date.now();
    if (saved.hidden) save({ hidden: false });
    clearTimeout(timers.current.flash);
    setView(null); speak(null); setFlash(null); setNow(at); setSent(at);
  }
  function close() { setView(null); body.current?.focus({ preventScroll: true }); }
  function hide() { setView(null); speak(null); if (mac) tell({ do: "hide" }); else save((x) => ({ hidden: !x.hidden })); }
  function go(path: string) {
    if (board && path === "/board#ask-pakku") {
      const panel = document.getElementById("ask-pakku");
      if (panel instanceof HTMLDetailsElement) {
        setView(null);
        panel.open = true;
        panel.scrollIntoView({ block: "start" });
        panel.querySelector("summary")?.focus({ preventScroll: true });
        return;
      }
    }
    if (mac) tell({ do: "open", path }); else if (desk) window.open(path, "_blank", "noopener"); else { setView(null); router.push(path); }
  }

  // --- What you tell it
  function remind(text: string, due: number) {
    const from = Date.now(), item = { id: crypto.randomUUID(), text: text.slice(0, 80), from, due };
    save((x) => ({ reminders: [...x.reminders, item].slice(-30) }));
    setNow(from); setView(null);
    squish(); sound("add"); feel("loved", "Likh liya", 1600);
    speak({ text: line("added", { title: item.text, due }) });
  }
  /** From a key or the list. A finished promise can't be opened again, so that one asks first. */
  function done(item: Item | undefined) {
    if (!item) { tickle(); speak({ text: line("free") }); return; }
    if (item.kind === "reminder" || bubble?.ask?.key === item.key) return void finish(item);
    setView(null); squish(); speak({ text: line("sure", item), ask: item });
  }
  async function finish(item: Item) {
    if (busy) return;
    const at = Date.now(), left = item.due - at;
    if (item.kind === "promise") {
      setBusy(true);
      try { setState(await api(`/api/tasks/${item.taskId}/done`, { done: true })); }
      catch (err) { speak({ text: problemIn(err) }); return; } finally { setBusy(false); }
    } else save((x) => ({ reminders: x.reminders.filter((r) => r.id !== item.key) }));
    // A promise counts until the end of its day, and a reminder gets two minutes.
    const late = -left > (item.kind === "promise" ? 6 * HOUR : 2 * MIN), early = left >= 5000;
    if (!late) save((x) => ({ onTime: x.onTime + 1 }));
    const crown = !late && read().onTime === CROWN_AT;
    setView(null);
    squish(1.4); sound(late ? "add" : "party");
    feel(late ? "loved" : "party", "Ho gaya!", late ? 2600 : 5200);
    if (!late && !calm) {
      setScraps(early ? 46 : 22);
      clearTimeout(timers.current.scraps);
      timers.current.scraps = window.setTimeout(() => setScraps(0), 3400);
    }
    speak({
      text: line(late ? "doneLate" : early ? "early" : "onTime", item, at) + (crown ? " Aur crown bhi mil gaya!" : ""),
      undo: item.kind === "reminder" ? () => undo(item, !late) : undefined,
    }, 8000);
  }
  function undo(item: Item, counted: boolean) {
    speak(null); setFlash(null); setScraps(0);
    save((x) => ({
      onTime: Math.max(0, x.onTime - (counted ? 1 : 0)),
      reminders: [...x.reminders, { id: item.key, text: item.title, from: item.from, due: item.due, ...(item.taskId && { taskId: item.taskId }), ...(item.snoozes && { snoozes: item.snoozes }) }],
    }));
  }
  function snooze(item: Item | undefined) {
    if (item?.kind !== "reminder") { tickle(); return; }
    if (!canSnooze(item)) { squish(); return speak({ text: line("enough", item), ask: item }); }
    const from = Date.now(), due = from + 10 * MIN;
    save((x) => ({ reminders: x.reminders.map((r) => (r.id === item.key ? snoozed(r, from) : r)), said: { ...x.said, [item.key]: 0 } }));
    setNow(from); sound("add");
    speak({ text: line("added", { title: item.title, due }) });
  }
  /** Letting it go is fine too. */
  function letGoOf(item: Item) {
    save((x) => ({ reminders: x.reminders.filter((r) => r.id !== item.key) }));
    speak({ text: "Theek hai, yaad nahi dilaunga.", undo: () => undo(item, false) }, 8000);
  }
  function notYet(item: Item) {
    if (item.kind === "reminder" || Date.now() < item.due) return speak(null);
    speak({ text: line("missed"), path: `/board#task-${item.taskId}` }, 9000);
  }
  async function startPromise() {
    if (board) { setView(null); board.add(); return; }
    setBusy(true); setProblem("");
    try {
      if (!state) setState(await api("/api/session", { kind: "own" })); // only now, so a visitor who never adds one has no board
      setView(null); setAdding(true);
    } catch (err) { setProblem(problemIn(err)); } finally { setBusy(false); }
  }

  // --- Once a second: has the time come to say something?
  const tick = useEffectEvent(() => {
    const at = Date.now();
    setNow(at);
    if (engaged || urgent || waiting) setTouched(at);
    if (grabbed || adding || view || document.querySelector("dialog[open]")) return;
    const said = read().said; // another tab may have said it already
    const due = items.filter((i) => popsPassed(i, at) > (said[i.key] ?? 0) && (!saved.hidden || i.kind === "reminder"));
    const asked = bubble?.ask, item = due.find((i) => i.key === asked?.key) ?? due.find((i) => i.kind === "reminder") ?? due[0];
    // One question at a time. The next one waits a minute for your answer, but a reminder doesn't wait behind a promise.
    if (asked && item && item.key !== asked.key && (asked.kind === "reminder" || item.kind === "promise") && at - (bubble.since ?? 0) < MIN) return;
    if (item) {
      const keep = Object.entries(said).slice(-80);
      const heard = due.filter((i) => i === item || i.kind === "promise"); // every reminder gets its turn. Old promises share one
      save({ met: true, hidden: false, said: Object.fromEntries([...keep, ...heard.map((i) => [i.key, popsPassed(i, at)])]) });
      const moment = at < item.due ? "soon" : at - item.due < 2 * MIN ? "due" : "late";
      tell({ do: "show" });
      squish(); sound(moment === "soon" ? "soon" : "due");
      speak({ text: line(moment, item), ask: item });
    } else if (!saved.met && !bubble) {
      save({ met: true });
      speak({ text: line("hello") }, 8000);
    } else if (waiting && !said[`you:${waiting.id}`] && !saved.hidden && !bubble) {
      save({ said: { ...said, [`you:${waiting.id}`]: 1 } });
      speak({ text: line("you"), path: `/board#task-${waiting.id}` }, 9000);
    }
  });
  useEffect(() => {
    const clock = setInterval(() => tick(), 1000), all = timers.current;
    return () => { clearInterval(clock); for (const timer of Object.values(all)) clearTimeout(timer); };
  }, []);

  const alone = !board;
  useEffect(() => { // no board yet is fine: then there are only reminders
    if (!alone) return;
    const load = () => { if (document.visibilityState === "visible") api<AppState>("/api/state").then(setMine, () => {}); };
    load();
    const again = setInterval(load, REFRESH);
    window.addEventListener("focus", load);
    return () => { clearInterval(again); window.removeEventListener("focus", load); };
  }, [alone]);

  useEffect(() => {
    const box = layer.current!;
    const watch = new ResizeObserver(() => setRoom({ w: box.clientWidth, h: box.clientHeight }));
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  // --- Being carried. It hangs from its thread, so it swings behind the hand.
  const hand = useRef({ down: false, moved: false, startX: 0, startY: 0, x: 0, y: 0, atX: 0, atY: 0, speedX: 0, angle: 0, turn: 0, flips: 0, falling: 0, last: 0, frame: 0, rubs: 0, rubDir: 0, rubAt: 0 });
  const where = (e: PointerEvent) => (mac ? [e.screenX, e.screenY] : [e.clientX, e.clientY]); // the Mac window moves with the hand

  function swing(time: number) {
    const h = hand.current, el = spot.current;
    if (!el) return;
    const dt = Math.min((time - h.last) / 1000, 0.032) || 0.016;
    h.last = time;
    const wasX = h.atX;
    if (h.down) {
      h.atX += (h.x - h.atX) * 0.42; h.atY += (h.y - h.atY) * 0.42;
    } else if (h.falling) {
      h.falling += 3200 * dt; h.atY += h.falling * dt;
      const floor = room.h - height;
      if (h.atY >= floor) { h.atY = floor; h.falling = 0; h.angle = h.turn = 0; squish(1.2); sound("land"); settle(0); }
    }
    const speed = (h.atX - wasX) / dt, pull = speed - h.speedX, before = h.turn;
    h.speedX = speed;
    h.turn += (-70 * Math.sin(h.angle) - 2.4 * h.turn) * dt + (h.down ? pull / 190 : 0);
    h.angle = Math.max(-1.25, Math.min(1.25, h.angle + h.turn * dt));
    if (h.down && Math.sign(before) !== Math.sign(h.turn) && Math.abs(h.angle) > 0.5) h.flips++;
    if (!mac && (h.down || h.falling)) { el.style.left = `${h.atX}px`; el.style.bottom = `${room.h - h.atY - height}px`; }
    el.style.setProperty("--swing", calm ? "0rad" : `${h.angle.toFixed(4)}rad`);
    if (h.down || h.falling || Math.abs(h.angle) + Math.abs(h.turn) > 0.01) h.frame = requestAnimationFrame(swing);
    else { h.frame = 0; el.style.setProperty("--swing", "0rad"); }
  }
  const settle = (up: number) => move({ x: Math.max(0, Math.min(1, hand.current.atX / Math.max(1, room.w - width))), up });
  useEffect(() => { const h = hand.current; return () => cancelAnimationFrame(h.frame); }, []);

  function press(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0) return;
    const [x, y] = where(e);
    Object.assign(hand.current, { down: false, moved: false, startX: x, startY: y });
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent<HTMLButtonElement>) {
    const h = hand.current, [x, y] = where(e);
    if (!(e.buttons & 1)) return rub(e);
    if (!h.down) {
      if (h.moved || hidden || Math.hypot(x - h.startX, y - h.startY) < 6) return;
      const box = spot.current!.getBoundingClientRect();
      spot.current!.style.transition = "";
      clearTimeout(timers.current.walk);
      Object.assign(h, { down: true, moved: true, atX: mac ? x : box.left, atY: mac ? y : box.top, speedX: 0, flips: 0, falling: 0, last: performance.now() });
      setWalking(false); setGrabbed(true); setView(null); speak(null); sound("boop");
      tell({ do: "grab", height });
      if (!h.frame) h.frame = requestAnimationFrame(swing);
    }
    h.x = mac ? x : x - width / 2; h.y = mac ? y : y - height * 0.05; // held by the top of its thread
  }
  function letGo() {
    const h = hand.current;
    if (!h.down) return;
    h.down = false;
    setGrabbed(false); stir();
    if (mac) tell({ do: "drop" }); // the app says if it's standing or hanging now
    else {
      h.atX = Math.max(0, Math.min(room.w - width, h.atX));
      const up = room.h - h.atY - height;
      if (up < 90) h.falling = 1; else settle(Math.min(up, room.h - height));
    }
    if (h.flips >= 7) { feel("dizzy", "Chakkar", 2800); speak({ text: line("dizzy") }); sound("dizzy"); }
  }
  /** Rub it with the pointer and it laughs. */
  function rub(e: PointerEvent) {
    const h = hand.current, way = Math.sign(e.movementX);
    if (e.pointerType !== "mouse" || !way || way === h.rubDir) return;
    h.rubs = e.timeStamp - h.rubAt < 350 ? h.rubs + 1 : 0;
    h.rubDir = way; h.rubAt = e.timeStamp;
    if (h.rubs >= 5 && !flash) { h.rubs = 0; tickle(); }
  }

  // --- It looks at your pointer, and listens to the Mac app
  const look = (x: number, y: number) => {
    const far = Math.hypot(x, y) || 1, much = Math.min(1, far / 160);
    spot.current?.style.setProperty("--look-x", `${((x / far) * 6 * much).toFixed(1)}px`);
    spot.current?.style.setProperty("--look-y", `${((y / far) * 4.5 * much).toFixed(1)}px`);
  };
  const fromMac = useEffectEvent((m: FromMac) => {
    if (m.do === "look") look(m.x, m.y);
    else if (m.do === "pinned" || m.do === "standing") {
      setMacPinned(m.do === "pinned");
      if (m.do === "standing") { Object.assign(hand.current, { angle: 0, turn: 0 }); squish(1.2); sound("land"); }
    } else if (m.do === "add") { if (view) close(); else open(); }
    else if (m.do === "done") done(items[0]);
    else if (m.do === "snooze") snooze(items.find((i) => i.kind === "reminder"));
    else if (m.do === "play") tickle();
    else if (m.do === "sleep") sleep();
    else if (m.do === "tick") tick();
  });
  useEffect(() => {
    const hear = (e: Event) => fromMac((e as CustomEvent<FromMac>).detail);
    const follow = (e: globalThis.PointerEvent) => {
      const box = body.current?.getBoundingClientRect();
      if (box) look(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height * 0.56);
    };
    window.addEventListener(FROM_MAC, hear);
    if (!mac) window.addEventListener("pointermove", follow, { passive: true });
    return () => { window.removeEventListener(FROM_MAC, hear); window.removeEventListener("pointermove", follow); };
  }, [mac]);
  useEffect(() => { // clicks beside the pet belong to the window behind it
    if (!mac) return;
    let before = "";
    const measure = setInterval(() => {
      const rects = [...document.querySelectorAll("[data-solid], dialog[open]")].map((el) => {
        const r = el.getBoundingClientRect();
        return [r.x, r.y, r.width, r.height].map(Math.round);
      });
      const text = JSON.stringify(rects);
      if (text !== before) { before = text; tell({ do: "solid", rects }); }
    }, 120);
    return () => clearInterval(measure);
  }, [mac]);
  useEffect(() => { tell({ do: "label", text: label }); }, [label]);
  const typing = !!view || adding;
  useEffect(() => { tell({ do: typing ? "focus" : "blur" }); }, [typing]);
  // A hidden window sleeps, so the app wakes it when there is something to say.
  const next = mac ? Math.min(...items.flatMap((i) => popsFor(i).slice(saved.said[i.key] ?? 0))) : Infinity;
  useEffect(() => { tell({ do: "next", at: Number.isFinite(next) ? next : null }); }, [next]);

  // --- A walk now and then
  const free = roams && saved.roam && !calm && !pinned && !hidden && !grabbed && !view && !bubble && !flash && !adding && !bed && (base === "happy" || base === "alert");
  const stroll = useEffectEvent(() => {
    const far = (60 + Math.random() * 150) * (Math.random() < 0.5 ? -1 : 1), seconds = Math.abs(far) / 48;
    if (mac) tell({ do: "walk", by: far, seconds });
    else {
      const free = room.w - width, from = at.x * free;
      const to = Math.max(0, Math.min(free, from + far < 0 || from + far > free ? from - far : from + far));
      if (free < 1 || !spot.current) return;
      spot.current.style.transition = `left ${seconds}s linear`;
      move({ x: to / free, up: 0 });
    }
    setWalking(true);
    timers.current.walk = window.setTimeout(() => { setWalking(false); if (spot.current) spot.current.style.transition = ""; }, seconds * 1000);
  });
  useEffect(() => {
    if (!free || walking) return;
    const next = setTimeout(() => stroll(), 7000 + Math.random() * 13000);
    return () => clearTimeout(next);
  }, [free, walking]);

  // --- Its own keys. They work only while the pet is selected, so they never clash with typing
  function key(e: KeyboardEvent) {
    if (e.key === "Escape") { if (view) close(); else speak(null); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || e.target !== body.current) return;
    const what = { n: open, d: () => done(items[0]), s: () => snooze(items.find((i) => i.kind === "reminder")), p: tickle, z: sleep, h: hide, "?": () => { open(); setView("keys"); } }[e.key.toLowerCase()];
    if (what) { e.preventDefault(); what(); }
  }

  // --- Where everything goes
  const wide = room.w, high = room.h;
  const x = mac ? 0.5 : at.x, up = mac || hidden ? 0 : Math.min(at.up, Math.max(0, high - height - 72));
  const left = (wide - width) * x, above = high - up - height;
  const beside = (w: number) => Math.max(8, Math.min(wide - w - 8, left + width / 2 - w / 2)) - left;
  const tight = Math.max(above, up) < 600 && up > 40, panelWide = Math.min(PANEL, wide - 16);
  const panel: CSSProperties = tight && wide > PANEL + width + 40
    ? { bottom: Math.max(8 - up, height - Math.min(high - 90, 620)), left: left > wide / 2 ? -panelWide - 8 : width + 8, maxHeight: Math.min(high - 90, 620) }
    : above >= up || above >= 600 ? { bottom: height + 10, left: beside(panelWide), maxHeight: Math.max(240, above - 20) }
    : { top: height + 8, left: beside(panelWide), maxHeight: up - 18 };
  const tellUp = above > 150;
  const status = top ? `${top.title}: ${timeLeft} ${t(top.due > now ? "petLeft" : "petLate")}` : t("petEmpty");

  return (
    <aside aria-label={saved.name} ref={layer} className="pointer-events-none fixed inset-x-0 top-0 bottom-(--bar) z-[15] overflow-clip" onKeyDown={key}>
      <div ref={spot} className={s.spot} data-hidden={hidden || undefined} style={{ width, left: `calc((100% - ${width}px) * ${x})`, bottom: up }}>
        <div className={s.swing}>
          <button ref={body} type="button" data-solid={hidden ? undefined : ""} aria-expanded={!!view} aria-label={`${saved.name}. ${status}`} title={view || bubble ? undefined : t("petHello")}
            className={s.touch} data-held={grabbed || undefined}
            onPointerDown={press} onPointerMove={drag} onPointerUp={letGo} onPointerCancel={letGo}
            onClick={() => { if (hand.current.moved) hand.current.moved = false; else if (view) close(); else open(); }}>
            <Creature mood={mood} label={label} strip={saved.strip} paper={saved.paper} wear={saved.wear} you={isYou} pinned={pinned && !grabbed} walking={walking} bed={bed} calm={calm} />
          </button>
        </div>
        {scraps > 0 && <Scraps many={scraps} strip={STRIPS[saved.strip][1]} />}

        <div role="status" className={`${s.bubble} ${bubble && !view && !hidden ? "" : "hidden"}`} data-solid={bubble && !view ? "" : undefined} data-below={!tellUp || undefined}
          style={{ width: BUBBLE, left: beside(BUBBLE), [tellUp ? "bottom" : "top"]: height + 12, "--tip": `${width / 2 - beside(BUBBLE)}px` } as CSSProperties}>
          {bubble && !view && <>
            <p lang="hi-Latn" className="pe-7 pt-0.5 leading-snug font-semibold">{bubble.text}</p>
            <button type="button" aria-label={t("petKeyClose")} onClick={() => speak(null)} className="absolute end-0 top-0 grid size-11 cursor-pointer place-items-center text-soft hover:text-foreground"><Icon name="close" size={16} /></button>
            {(bubble.ask || bubble.undo || bubble.path) && (
              <div lang="hi-Latn" className="mt-2 flex flex-wrap gap-1.5">
                {bubble.ask && <>
                  {toAnswer(bubble.ask)
                    ? <button type="button" onClick={() => { speak(null); go(`/board#task-${bubble.ask!.taskId}`); }} className="button min-h-11 flex-1 px-3 text-sm whitespace-nowrap">Jawab do</button>
                    : <button type="button" disabled={busy} onClick={() => void finish(bubble.ask!)} className="button min-h-11 flex-1 px-3 text-sm whitespace-nowrap">Ho gaya!</button>}
                  {bubble.ask.kind === "reminder" && !canSnooze(bubble.ask) && <>
                    {toAnswer(bubble.ask) && <button type="button" onClick={() => { const { taskId } = bubble.ask!; speak(null); askWhy(taskId!); go(`/board#task-${taskId}`); }} className="button-line min-h-11 flex-1 px-3 text-sm whitespace-nowrap">Kya rok raha hai?</button>}
                    <button type="button" onClick={() => letGoOf(bubble.ask!)} className="button-line min-h-11 flex-1 px-3 text-sm whitespace-nowrap">Rehne do</button>
                  </>}
                  {bubble.ask.kind === "reminder" && canSnooze(bubble.ask) && bubble.ask.due <= now && <button type="button" onClick={() => snooze(bubble.ask)} className="button-line min-h-11 flex-1 px-3 text-sm whitespace-nowrap">10 min aur</button>}
                  <button type="button" onClick={() => notYet(bubble.ask!)} className="button-quiet min-h-11 text-sm whitespace-nowrap">Abhi nahi</button>
                </>}
                {bubble.path && <button type="button" onClick={() => { speak(null); go(bubble.path!); }} className="button min-h-11 flex-1 px-3 text-sm"><T k={board ? "petShow" : "petBoard"} /></button>}
                {bubble.undo && <button type="button" onClick={bubble.undo} className="button-quiet -ms-2 min-h-11 text-sm">Galti se? Wapas karo</button>}
              </div>
            )}
          </>}
        </div>

        {view && (
          <section aria-label={saved.name} data-solid="" className={`${s.panel} sheet`} style={{ width: panelWide, ...panel }}>
            <PetPanel canAsk={!!state?.tasks.some(task => task.status === "open")} view={view} onView={setView} onClose={close} saved={saved} now={now} items={items} sample={state?.kind === "story"} here={!!board} busy={busy} problem={problem} you={waiting && { ...waiting, count: priority?.rootId === waiting.id ? priority.downstream.length : 0 }}
              onAdd={remind} onPromise={() => void startPromise()} onDone={done} onBoard={go} onHide={hide}
              onRemove={(i) => save((v) => ({ reminders: v.reminders.filter((r) => r.id !== i.key) }))} />
          </section>
        )}
      </div>
      {adding && state && (
        <div className="pointer-events-auto">
          <AddPromise listening={workspace?.audioLang} localized={!!workspace && workspace.features.document.why !== "This isn't set up here yet."} today={state.today} read={(form) => api<TaskDraft>("/api/intake", form)}
            save={async (draft) => { setState(await api("/api/tasks", draft)); squish(); sound("add"); feel("loved", "Likh liya", 2000); }} onClose={() => setAdding(false)} />
        </div>
      )}
    </aside>
  );
}

/** Torn paper, thrown when a job is finished in time. */
function Scraps({ many, strip }: { many: number; strip: string }) {
  const colours = ["#fffaf0", "#f0a91f", strip, "#8fd0ee", "#f4a07c"];
  return (
    <div aria-hidden className={s.scraps}>
      {Array.from({ length: many }, (_, i) => {
        const a = Math.sin(i * 91.7 + many) * 0.5 + 0.5, b = Math.sin(i * 37.3) * 0.5 + 0.5, c = Math.sin(i * 12.9) * 0.5 + 0.5; // scattered, but the same on every render
        return <i key={i} style={{ background: colours[i % colours.length], width: 7 + b * 9, height: 6 + c * 7, animationDelay: `${c * 180}ms`, animationDuration: `${1900 + b * 1200}ms`,
          "--dx": `${(a - 0.5) * 330}px`, "--peak": `${-90 - b * 190}px`, "--turn": `${(c - 0.5) * 1500}deg` } as CSSProperties} />;
      })}
    </div>
  );
}
