"use client";
import Link from "next/link";
import { useAccount } from "./account";
import { Icon } from "./icons";
import { useWords, T } from "./Locale";

/** "Sign in" at the top of every page, or your initial once you have. */
export function AccountButton() {
  const account = useAccount();
  const { t } = useWords();
  if (!account?.enabled) return null;
  if (!account.user) {
    // A plain link: the route sends the browser to Google, which a client-side navigation can't follow.
    return ( // only a wide screen has room for the words, and the narrowest phones have none at all: Settings has it
      <a href="/api/auth/google" title={t("signIn")} className="button-line min-h-11 min-w-11 shrink-0 px-2.5 text-sm whitespace-nowrap max-[22rem]:hidden xl:px-3">
        <Icon name="user" className="xl:hidden" /><span className="max-xl:sr-only"><T k="signIn" /></span>
      </a>
    );
  }
  const name = account.user.name || "?";
  return (
    <Link href="/help#account" aria-label={`${t("accountTitle")}: ${name}`} title={name}
      className="grid size-11 shrink-0 max-[22rem]:hidden place-items-center rounded-full bg-foreground pt-0.5 font-bold text-on-ink">
      <bdi>{[...name][0]?.toUpperCase()}</bdi>
    </Link>
  );
}
