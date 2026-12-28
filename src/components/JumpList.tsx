"use client";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import type { AppState } from "@/contracts/types";
import { api } from "./api";
import { Icon, type IconName } from "./icons";
import { inWords, T, useWords } from "./Locale";
import { matches } from "./jump";
import { setMotion, setTheme } from "./use-look";
import type { CopyKey } from "./copy";

/** Anywhere in the app: Ctrl K, or ⌘ K on a Mac. No key works on its own, so nothing happens by accident while you type. */
export function JumpButton() {
  const [open, setOpen] = useState(false);
  const { t } = useWords();
  const mac = useSyncExternalStore(() => () => {}, () => /Mac|iPhone|iPad/.test(navigator.platform), () => false);
  useEffect(() => {
    const press = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) setOpen(true); // a call or a half-written answer comes first
      }
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, []);
  return (
    <>
      <button type="button" aria-label={t("jumpTo")} aria-keyshortcuts="Control+K Meta+K" onClick={() => setOpen(true)}
        className="jump flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control text-soft hover:text-foreground xl:border-[1.5px] xl:border-line xl:ps-3 xl:pe-2 xl:hover:border-foreground">
        <Icon name="search" size={19} />
        <span aria-hidden className="hidden pt-1 text-sm xl:block">{t("jumpTo")}</span>
        <kbd aria-hidden className="ms-3 hidden rounded border border-line px-1.5 pt-0.5 font-sans text-xs xl:block">{mac ? "⌘K" : "Ctrl K"}</kbd>
      </button>
      {open && <JumpList onClose={() => setOpen(false)} />}
    </>
  );
}

interface Item { id: string; group: CopyKey; icon: IconName; label: string; go: () => void }
/** Asks the board to open "Add a promise". On another page it goes there first. */
export const ADD = "kal-pakka-add";

function JumpList({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const { t, words } = useWords();
  const [typed, setTyped] = useState("");
  const [at, setAt] = useState(0);
  const [tasks, setTasks] = useState<AppState["tasks"]>([]);
  const id = useId();
  useEffect(() => {
    box.current?.showModal();
    let here = true; // no board yet is fine: then there are only pages and settings
    api<AppState>("/api/state").then((s) => { if (here) setTasks(s.tasks); }, () => {});
    return () => { here = false; };
  }, []);

  const items = useMemo<Item[]>(() => {
    const page = (href: string, icon: IconName, label: string): Item => ({ id: href, group: "jumpPages", icon, label, go: () => router.push(href) });
    const look = (key: CopyKey, icon: IconName, go: () => void): Item => ({ id: key, group: "jumpLook", icon, label: t(key), go });
    return [
      ...tasks.map((task): Item => ({ id: task.id, group: "jumpTasks", icon: "calendar",
        label: task.contactName ? `${task.title} · ${task.contactName}` : task.title, go: () => router.push(`/board#task-${task.id}`) })),
      page("/board", "today", words.today),
      { id: "add", group: "jumpPages", icon: "plus", label: words.add, go: () => {
        if (location.pathname === "/board") window.dispatchEvent(new Event(ADD)); else router.push("/board#add");
      } },
      page("/inbox", "inbox", words.inbox), page("/memory", "search", words.memory), page("/help", "settings", words.help),
      page("/game", "phone", t("game")), page("/dangal", "phone", "Bahana Dangal"), page("/mirror", "phone", "Khud ko call karo"),
      ...(document.documentElement.dataset.rooms ? [page("/room", "chat", "Panchayat")] : []),
      page("/pet", "clock", t("petJump")), page("/", "arrow", "Kal Pakka"),
      look("themeLight", "sun", () => setTheme("light")), look("themeDark", "moon", () => setTheme("dark")), look("themeAuto", "auto", () => setTheme("system")),
      look("motionOn", "play", () => setMotion("on")), look("motionOff", "still", () => setMotion("still")),
    ];
  }, [router, t, tasks, words]);
  const shown = items.filter((i) => matches(typed, i.label) || matches(typed, inWords(i.label)));
  const now = Math.min(at, shown.length - 1);

  function choose(item: Item) {
    box.current?.close(); // first, so the page underneath can scroll and take the keyboard
    item.go();
  }
  function key(e: KeyboardEvent) {
    const move = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (move && shown.length) {
      e.preventDefault();
      const next = (now + move + shown.length) % shown.length;
      setAt(next);
      list.current?.querySelector(`[data-n="${next}"]`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && shown[now]) { e.preventDefault(); choose(shown[now]); }
  }
  let heading: string | null = null;
  return (
    <dialog ref={box} aria-label={t("jumpTo")} onClose={onClose} onPointerDown={(e) => { if (e.target === e.currentTarget) box.current?.close(); }}
      className="window rounded-sheet bg-paper p-0 text-foreground shadow-held sm:mx-auto sm:mt-[12vh] sm:w-[min(36rem,calc(100vw-3rem))]">
      <div className="flex items-center gap-3 border-b border-line ps-4 pe-2">
        <Icon name="search" className="shrink-0 text-soft" />
        <input role="combobox" aria-expanded aria-controls={`${id}-list`} aria-activedescendant={shown[now] && `${id}-${now}`} aria-label={t("jumpTo")} aria-autocomplete="list"
          autoFocus autoComplete="off" spellCheck={false} dir="auto" value={typed} placeholder={t("jumpHint")} onKeyDown={key}
          onChange={(e) => { setTyped(e.target.value); setAt(0); }} className="h-15 min-w-0 flex-1 bg-transparent pt-1.5 text-lg outline-none placeholder:text-soft" />
        <CloseX onClick={() => box.current?.close()} />
      </div>
      {shown.length === 0 && <p role="status" className="px-5 py-6 text-soft"><T k="jumpNone" /></p>}
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label={t("jumpTo")} className="max-h-[min(26rem,58vh)] overflow-y-auto overscroll-contain p-2">
        {shown.map((item, n) => {
          const first: ReactNode = item.group !== heading && <li key={item.group} role="presentation" className="px-3 pt-3 pb-1 text-sm font-semibold text-soft">{t(item.group)}</li>;
          heading = item.group;
          return [first, (
            <li key={item.id} id={`${id}-${n}`} data-n={n} role="option" aria-selected={n === now} onClick={() => choose(item)} onPointerMove={() => setAt(n)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-control px-3 pt-1 ${n === now ? "bg-paper-2 shadow-[inset_3px_0_0_var(--thread)] rtl:shadow-[inset_-3px_0_0_var(--thread)]" : ""}`}>
              <Icon name={item.icon} className="shrink-0 -translate-y-0.5 text-soft" /><bdi>{item.label}</bdi>
            </li>
          )];
        })}
      </ul>
    </dialog>
  );
}
function CloseX({ onClick }: { onClick: () => void }) {
  const { msg } = useWords();
  return <button type="button" aria-label={msg.close} onClick={onClick} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-soft hover:text-foreground"><Icon name="close" /></button>;
}
