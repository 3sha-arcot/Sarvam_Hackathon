"use client";
import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import type { Workspace } from "@/contracts/extras";
import { AccountButton } from "./AccountButton";
import { Icon, Mark, type IconName } from "./icons";
import { JumpButton } from "./JumpList";
import { DisplayLanguage, LocaleFrame, T, useChoice, useWords } from "./Locale";
import { htmlLanguage } from "./messages";
import type { Words } from "./ui-words";

export const PAGES = [["today", "/board", "today"], ["inbox", "/inbox", "inbox"], ["memory", "/memory", "search"], ["help", "/help", "settings"]] as const satisfies
  readonly (readonly [keyof Words, string, IconName])[];
export const CODE = "https://github.com/3sha-arcot/Sarvam_Hackathon";

/** The top of every page. The four places sit in it on a wide screen, and along the bottom on a phone. */
export function TopBar({ here, bare = false }: { here?: keyof Words; /** Over the hero, with no background and no places. */ bare?: boolean }) {
  const { lang, words, t } = useWords();
  return (
    <header style={{ viewTransitionName: "bar" }} className={bare ? "relative z-20" : "sticky top-0 z-20 border-b border-line bg-background"}>
      <a href="#page" className="button sr-only start-3 top-2 focus:not-sr-only focus:absolute focus:z-10 focus:px-5"><T k="skip" /></a>
      <div className="mx-auto flex h-16 w-full max-w-[88rem] items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-10">
        <Link href="/" aria-label={t("home")} className="flex shrink-0 items-center gap-2 rounded-control py-1 pe-1">
          <Mark /><span lang="en" className="headline pt-1.5 text-[1.35rem] leading-none whitespace-nowrap">Kal Pakka</span>
        </Link>
        {!bare && (
          <nav aria-label="Main" lang={htmlLanguage(lang)}
            className="tabs flex max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-20 max-sm:border-t max-sm:border-line max-sm:bg-paper max-sm:pb-[env(safe-area-inset-bottom)] sm:h-full sm:gap-1 lg:ms-6">
            {PAGES.map(([name, href, icon]) => (
              <Link key={name} href={href} aria-current={name === here ? "page" : undefined}
                className={`relative flex items-center justify-center text-center leading-tight -outline-offset-3 transition-colors max-sm:h-16 max-sm:min-w-0 max-sm:flex-1 max-sm:flex-col max-sm:gap-1 max-sm:px-1 max-sm:text-xs sm:px-3 sm:pt-1.5 ${name === here ? "font-bold" : "text-soft hover:text-foreground"}`}>
                <Icon name={icon} className="sm:hidden" />
                <span className="max-w-full max-sm:truncate max-sm:leading-[1.3]">{words[name]}</span>
                {name === here && <span aria-hidden className="absolute inset-x-3 top-0 h-[3px] bg-thread sm:top-auto sm:-bottom-px" />}
              </Link>
            ))}
          </nav>
        )}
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
export function Shell({ here, workspace, children }: { here?: keyof Words; workspace: Workspace | null; children: ReactNode }) {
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
    <footer className="border-t-[3px] border-thread bg-dado pb-(--bar) text-dado-ink">
      <div className="mx-auto flex w-full max-w-[88rem] flex-wrap items-end justify-between gap-x-12 gap-y-6 px-4 py-9 sm:px-6 lg:px-10">
        <div className="max-w-lg">
          <p lang="en" className="headline text-2xl">Kal Pakka</p>
          <p className="mt-1"><T k="footPromise" /></p>
          <p className="mt-3 text-sm opacity-85"><T k="footBuilt" /></p>
        </div>
        <ul className="-mb-2 flex flex-wrap gap-x-6">
          {([["/board", <T key="b" k="board" />], ["/game", <T key="g" k="game" />], [CODE, <T key="c" k="code" />], ["/privacy", <T key="p" k="privacy" />]] as const).map(([href, label]) => (
            <li key={href}><Link href={href} className="link inline-block py-2">{label}</Link></li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
