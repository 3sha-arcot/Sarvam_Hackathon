"use client";
import { DisplayLanguage, LocaleFrame, useChoice } from "./Locale";
import { htmlLanguage } from "./messages";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Workspace } from "@/contracts/extras";
import { UI, type Words } from "./ui-words";

const PAGES: [keyof Words, string][] = [["today", "/board"], ["inbox", "/inbox"], ["memory", "/memory"], ["help", "/help"]];

/** The same four places on every page, and one honest line when Sarvam is off. */
export function Shell({ here, workspace, children }: { here: keyof Words; workspace: Workspace | null; children: ReactNode }) {
  const lang = useChoice() ?? workspace?.uiLang ?? "en-IN";
  const sample = workspace && Object.values(workspace.features).some((f) => f.state === "sample");
  return (
    <LocaleFrame saved={lang}>
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pt-4 pb-10">
      <DisplayLanguage />
      <nav aria-label="Main" lang={htmlLanguage(lang)} className="mb-6 flex overflow-x-auto overflow-y-hidden border-b border-foreground/20 sm:gap-1">
        {PAGES.map(([name, href]) => (
          <Link key={name} href={href} aria-current={name === here ? "page" : undefined}
            className={`px-1.5 pt-2.5 pb-1.5 text-center whitespace-nowrap -outline-offset-2 max-sm:flex-auto sm:px-4 ${name === here
              ? "border-b-[3px] border-foreground font-bold" : "text-soft hover:text-foreground"}`}>{UI[lang][name]}</Link>
        ))}
      </nav>
      {sample && (
        <p dir="ltr" lang="en" className="mb-6 rounded-lg bg-foreground/8 px-3 pt-2.5 pb-1.5 text-sm">
          <strong>Sample mode.</strong> Sarvam is off here, so what it would read, say or translate is made up.
        </p>
      )}
      {children}
    </div>
    </LocaleFrame>
  );
}
