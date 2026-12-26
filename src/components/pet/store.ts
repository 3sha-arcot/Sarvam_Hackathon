import { useSyncExternalStore } from "react";
import { PAPERS, STRIPS, WEARS, type Paper, type Strip, type Wear } from "./Creature";
import { VOICES, type Voice } from "./lines";
import type { Reminder } from "./mood";

// What the pet remembers. It stays in this browser and never reaches the server.
export const SIZES = { small: 100, medium: 136, large: 184 } as const;
export const CROWN_AT = 5;
/** `x`: 0 is the left edge and 1 the right. `up`: how high it hangs in pixels, and 0 means it's standing. */
export interface Spot { x: number; up: number }
export type Place = "board" | "page" | "desk";
/** Where it is until you carry it somewhere else. */
export const FIRST: Record<Place, Spot> = { board: { x: 0.985, up: 0 }, page: { x: 0.86, up: 380 }, desk: { x: 0.5, up: 0 } };
export interface Saved {
  name: string; strip: Strip; paper: Paper; wear: Wear; size: keyof typeof SIZES; voice: Voice;
  sound: boolean; roam: boolean; hidden: boolean; met: boolean;
  spots: Partial<Record<Place, Spot>>;
  reminders: Reminder[];
  /** How often it has already spoken about each thing. */
  said: Record<string, number>;
  onTime: number;
}
const FRESH: Saved = {
  name: "Pakku", strip: "ink", paper: "cream", wear: "none", size: "medium", voice: "sweet",
  sound: true, roam: true, hidden: false, met: false, spots: {}, reminders: [], said: {}, onTime: 0,
};
const KEY = "kal-pakka-pet", CHANGED = "kal-pakka-pet-change";

let raw: string | null = null, now: Saved = FRESH;
function parse(text: string | null): Saved {
  try {
    const got = { ...FRESH, ...JSON.parse(text ?? "{}") } as Saved;
    if (!(got.strip in STRIPS)) got.strip = FRESH.strip;
    if (!(got.paper in PAPERS)) got.paper = FRESH.paper;
    if (!(got.wear in WEARS)) got.wear = FRESH.wear;
    if (!(got.size in SIZES)) got.size = FRESH.size;
    if (!(got.voice in VOICES)) got.voice = FRESH.voice;
    if (typeof got.spots !== "object" || !got.spots) got.spots = {};
    if (!Array.isArray(got.reminders)) got.reminders = [];
    return got;
  } catch { return FRESH; }
}
export function read(): Saved {
  try {
    const text = localStorage.getItem(KEY);
    if (text !== raw) { raw = text; now = parse(text); }
  } catch { /* Keep it for this tab. */ }
  return now;
}
export function save(change: Partial<Saved> | ((s: Saved) => Partial<Saved>)) {
  const before = read();
  now = { ...before, ...(typeof change === "function" ? change(before) : change) };
  try { raw = JSON.stringify(now); localStorage.setItem(KEY, raw); } catch { /* Keep it for this tab. */ }
  window.dispatchEvent(new Event(CHANGED));
}
function listen(notify: () => void) {
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify); // another tab
  return () => { window.removeEventListener(CHANGED, notify); window.removeEventListener("storage", notify); };
}
export const useSaved = () => useSyncExternalStore(listen, read, () => null);
