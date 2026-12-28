"use client";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import type { Workspace } from "@/contracts/extras";
import { AccountButton } from "./AccountButton";
import { Icon, Mark, type IconName } from "./icons";
import { JumpButton } from "./JumpList";
import { DisplayLanguage, LocaleFrame, T, useChoice, useWords } from "./Locale";
import { htmlLanguage } from "./messages";

type Place = "today" | "inbox" | "memory" | "pet" | "game" | "help";
const PLACES: readonly (readonly [Place, string, IconName])[] = [["today", "/board", "today"], ["inbox", "/inbox", "inbox"], ["memory", "/memory", "search"],
  ["pet", "/pet", "clock"], ["game", "/game", "phone"], ["help", "/help", "settings"]];
export const CODE = "https://github.com/3sha-arcot/Sarvam_Hackathon";

/** The top of every page. The places sit in it on a laptop, and along the bottom on a phone or tablet. */
export function TopBar({ here }: { here?: Place }) {
  const { lang, words, t } = useWords();
  return (
    <header style={{ viewTransitionName: "bar" }} className="top sticky top-0 z-20">
      <a href="#page" className="button sr-only start-3 top-2 focus:not-sr-only focus:absolute focus:z-10 focus:px-5"><T k="skip" /></a>
      <div className="mx-auto flex h-16 w-full max-w-[88rem] items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label={t("home")} className="flex shrink-0 items-center gap-2 rounded-control py-1 pe-1">
          <Mark /><span lang="en" translate="no" className="show pt-1.5 text-[1.6rem] max-sm:text-[1.2rem] max-[22rem]:hidden leading-none whitespace-nowrap">Kal Pakka</span>
        </Link>
        <nav aria-label="Main" lang={htmlLanguage(lang)}
          className="tabs flex max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-20 max-lg:pb-[env(safe-area-inset-bottom)] lg:ms-3 lg:h-full xl:ms-6 xl:gap-1">
          {PLACES.map(([name, href, icon]) => (
            <Link key={name} href={href} aria-current={name === here ? "page" : undefined}
              className={`relative flex items-center justify-center text-center leading-tight -outline-offset-3 transition-colors max-lg:h-16 max-lg:min-w-0 max-lg:flex-1 max-lg:flex-col max-lg:gap-1 max-lg:px-px max-lg:text-xs max-sm:text-[0.6875rem] lg:px-2.5 lg:pt-1.5 xl:px-3 ${name === here ? "font-bold" : "text-soft hover:text-foreground"}`}>
              <Icon name={icon} className="lg:hidden" />
              <span className="max-w-full lg:whitespace-nowrap max-lg:truncate max-lg:leading-[1.3]">{name === "pet" ? <T k="menuPet" /> : name === "game" ? <T k="menuGame" /> : words[name]}</span>
              {name === here && <span aria-hidden className="absolute inset-x-3 top-0 h-[5px] rounded-b bg-thread lg:top-auto lg:bottom-0 lg:rounded-t lg:rounded-b-none" />}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex min-w-0 items-center gap-1">
          <JumpButton />
          <DisplayLanguage />
          <AccountButton />
        </div>
      </div>
    </header>
  );
}

/** The same frame on every page of the app, and one honest line when Sarvam is off. */
export function Shell({ here, workspace, children }: { here?: Place; workspace: Workspace | null; children: ReactNode }) {
  const lang = useChoice() ?? workspace?.uiLang ?? "en-IN";
  const sample = workspace && Object.values(workspace.features).some((f) => f.state === "sample");
  return (
    <LocaleFrame saved={lang}>
      <TopBar here={here} />
      <div id="page" tabIndex={-1} className="mx-auto flex w-full max-w-[88rem] flex-1 flex-col px-4 pt-6 pb-14 outline-none sm:px-6 lg:px-10 lg:pt-9">
        {sample && (
          <p className="mb-7 self-start rounded-control border border-dashed border-foreground/40 px-3.5 pt-2.5 pb-1.5 text-sm">
            <strong><T k="sampleTitle" /></strong> <T k="sampleText" />
          </p>
        )}
        <ViewTransition enter="page" exit="page" default="none"><div className="flex flex-1 flex-col">{children}</div></ViewTransition>
      </div>
      <Footer />
    </LocaleFrame>
  );
}

/** The painted band along the bottom of the wall. */
export function Footer() {
  return (
    <footer className="apron pb-(--bar)">
      <div className="mx-auto flex w-full max-w-[88rem] flex-wrap items-end justify-between gap-x-12 gap-y-6 px-4 py-9 sm:px-6 lg:px-10">
        <div className="max-w-lg">
          <p lang="en" translate="no" className="show text-3xl text-[#ffe3a6]">Kal Pakka</p>
          <p className="mt-1"><T k="footPromise" /></p>
          <p className="mt-3 text-sm opacity-85"><T k="footBuilt" /></p>
        </div>
        <ul className="-mb-2 flex flex-wrap gap-x-6">
          {([["/board", <T key="b" k="board" />], ["/game", <T key="g" k="game" />], ["/dangal", "Bahana Dangal"], ["/room", "Panchayat"], ["/mirror", "Khud ko call karo"], ["/pipeline", "How it works"], [CODE, <T key="c" k="code" />], ["/privacy", <T key="p" k="privacy" />]] as const).map(([href, label]) => (
            <li key={href} className={href === "/room" ? "rooms-only" : undefined}><Link href={href} className="link inline-block py-2">{label}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
