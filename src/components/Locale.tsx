"use client";
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import type { Lang } from "@/contracts/extras";
import { direction, isLang, normalizeLocale } from "@/core/languages";
import { LangPicker } from "./LangPicker";
import { htmlLanguage, MESSAGES, type Messages } from "./messages";
import { REVIEW } from "./review";
import { UI } from "./ui-words";

const Context = createContext<Lang>("en-IN");
const storageKey = "kal-pakka-ui";
const change = "kal-pakka-ui-change";
let sessionChoice: Lang | null = null;
function listen(notify: () => void) {
  window.addEventListener(change, notify);
  return () => window.removeEventListener(change, notify);
}
function read(): Lang | null {
  if (sessionChoice) return sessionChoice;
  try {
    const lang = localStorage.getItem(storageKey);
    return isLang(lang) && Object.hasOwn(UI, lang) ? lang : null;
  } catch { return null; }
}

export function chooseUI(lang: Lang) {
  sessionChoice = lang;
  try { localStorage.setItem(storageKey, lang); } catch { /* Keep it for this tab. */ }
  window.dispatchEvent(new Event(change));
}
export const useChoice = () => useSyncExternalStore(listen, read, () => null);
export function useWords() {
  const lang = useContext(Context);
  return { lang, review: REVIEW[lang], msg: MESSAGES[lang], words: UI[lang] };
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
  return <Context.Provider value={lang}>{children}</Context.Provider>;
}

export function DisplayLanguage() {
  const { lang, msg } = useWords();
  return <div className="max-w-full self-end">
    <LangPicker label={msg.language} value={lang} onPick={chooseUI} />
  </div>;
}

export function Label({ name }: { name: keyof Messages }) {
  return useWords().msg[name];
}
