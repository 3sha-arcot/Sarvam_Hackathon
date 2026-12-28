"use client";
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Lang } from "@/contracts/extras";
import { direction, isLang, normalizeLocale } from "@/core/languages";
import { copyIn, type CopyKey } from "./copy";
import { LangPicker } from "./LangPicker";
import { htmlLanguage, MESSAGES, type Messages } from "./messages";
import { SAVED_LANGUAGE } from "./look";
import { REVIEW } from "./review";
import { follow, speaker, type Say, type Words } from "./tongue";
import { UI } from "./ui-words";

const Context = createContext<Lang>("en-IN");
const change = "kal-pakka-ui-change";
let sessionChoice: Lang | null = null;
function listen(notify: () => void) {
  window.addEventListener(change, notify);
  return () => window.removeEventListener(change, notify);
}
function read(): Lang | null {
  if (sessionChoice) return sessionChoice;
  try {
    const lang = localStorage.getItem(SAVED_LANGUAGE);
    return isLang(lang) && Object.hasOwn(UI, lang) ? lang : null;
  } catch { return null; }
}

export function chooseUI(lang: Lang) {
  sessionChoice = lang;
  try { localStorage.setItem(SAVED_LANGUAGE, lang); } catch { /* Keep it for this tab. */ }
  window.dispatchEvent(new Event(change));
}
export const useChoice = () => useSyncExternalStore(listen, read, () => null);
export function useWords() {
  const lang = useContext(Context);
  return { lang, review: REVIEW[lang], msg: MESSAGES[lang], words: UI[lang], t: (key: CopyKey) => copyIn(lang, key) };
}

let say: Say = () => null;
/** A line as it stands on the screen now, for searching in what someone sees. */
export const inWords = (text: string) => say(text) ?? text;

/** Everything on the page that isn't in English yet follows the choice, a moment after it's made. */
function useTongue(lang: Lang, tag: string, dir: string) {
  useEffect(() => {
    const root = document.documentElement, ready = () => { delete root.dataset.wait; };
    if (lang === "en-IN") return ready();
    let undo = () => {}, left = false;
    import(`./translations/${lang}.json`).then((list: { default: Words }) => {
      if (left) return;
      say = speaker(list.default, dir === "rtl");
      undo = follow(root, tag, dir, say);
    }).catch(() => { /* Offline, perhaps. The page stays in English and works. */ }).finally(ready);
    return () => { left = true; undo(); say = () => null; };
  }, [lang, tag, dir]);
}

export function LocaleFrame({ children, saved }: { children: ReactNode; saved?: Lang }) {
  const lang = useChoice() ?? saved ?? "en-IN";
  const tag = htmlLanguage(lang);
  const dir = direction(normalizeLocale(lang)!);
  useEffect(() => {
    const root = document.documentElement;
    root.lang = tag;
    root.dir = dir;
    return () => { root.lang = "en"; root.dir = "ltr"; };
  }, [dir, tag]);
  useTongue(lang, tag, dir);
  // One box around the whole page. Next.js scrolls to every top-level part of a new page in turn, and a bar that
  // sticks to the top never brings it back up, so the home page opened at its footer.
  return <Context.Provider value={lang}><div className="flex flex-1 flex-col">{children}</div></Context.Provider>;
}

export function DisplayLanguage() {
  const { lang, msg } = useWords();
  return <LangPicker compact label={msg.language} value={lang} onPick={chooseUI} />;
}

/** One line from copy.ts. English and Hindi are written there. The other languages come from ./translations/. */
export function T({ k }: { k: CopyKey }) {
  return useWords().t(k);
}

export function Label({ name }: { name: keyof Messages }) {
  return useWords().msg[name];
}
