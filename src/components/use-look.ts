"use client";
import { useSyncExternalStore } from "react";
import { MOTION, THEME } from "./look";

// How the app looks and moves on this device. Nothing here reaches the server.
export type Theme = "system" | "light" | "dark";
export type Motion = "on" | "still";
const CHANGED = "kal-pakka-look";

const calmNow = () => matchMedia("(prefers-reduced-motion: reduce)");
function listen(notify: () => void) {
  const query = calmNow();
  window.addEventListener(CHANGED, notify);
  query.addEventListener("change", notify);
  return () => { window.removeEventListener(CHANGED, notify); query.removeEventListener("change", notify); };
}
function save(name: "theme" | "motion", key: string, value: string, normal: string) {
  const root = document.documentElement;
  if (value === normal) delete root.dataset[name]; else root.dataset[name] = value;
  try { if (value === normal) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* Keep it for this tab. */ }
  window.dispatchEvent(new Event(CHANGED));
}
export const setTheme = (t: Theme) => save("theme", THEME, t, "system");
export const setMotion = (m: Motion) => save("motion", MOTION, m, "on");

export const useTheme = () => useSyncExternalStore(listen, () => (document.documentElement.dataset.theme ?? "system") as Theme, () => "system" as Theme);
export const useMotion = () => useSyncExternalStore(listen, () => (document.documentElement.dataset.motion ?? "on") as Motion, () => "on" as Motion);
/** True when nothing should move just for show: the system asks for less motion, or "Nothing moves" was chosen. */
const isCalm = () => calmNow().matches || document.documentElement.dataset.motion === "still";
export const useCalm = () => useSyncExternalStore(listen, isCalm, () => true);
/** The same, for something the server has already laid out for moving, so that the page doesn't jump when it starts. */
export const useStill = () => useSyncExternalStore(listen, isCalm, () => false);

const WIDE = "(min-width: 64rem)";
function listenWide(notify: () => void) {
  const query = matchMedia(WIDE);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}
/** A screen with room beside the page. */
export const useWide = () => useSyncExternalStore(listenWide, () => matchMedia(WIDE).matches, () => false);

/** The real colour behind something like "var(--thread)" in this theme, for drawing on a canvas. */
export function colourOf(el: HTMLElement, value: string): string {
  const before = el.style.color;
  el.style.color = value;
  const got = getComputedStyle(el).color;
  el.style.color = before;
  return got;
}
