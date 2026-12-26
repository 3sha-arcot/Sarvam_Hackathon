"use client";
import { useEffect, useState } from "react";
import type { PetCopy } from "@/core/pet-copy";
import { api } from "./api";

export interface AccountView {
  /** False where signing in isn't set up. Then nothing about accounts is shown. */
  enabled: boolean;
  /** The Telegram bot is set up. */
  bot?: boolean;
  user: { id: string; name: string; telegram: boolean; pet: PetCopy | null } | null;
}

let asked: Promise<AccountView> | null = null;
/** Asked once a page, however many parts want to know. `fresh` asks again. */
export function readAccount(fresh = false): Promise<AccountView> {
  if (fresh || !asked) {
    asked = api<AccountView>("/api/account");
    asked.catch(() => { asked = null; });
  }
  return asked;
}

/** Null until we know. */
export function useAccount(): AccountView | null {
  const [account, setAccount] = useState<AccountView | null>(null);
  useEffect(() => {
    let gone = false;
    readAccount().then((a) => { if (!gone) setAccount(a); }, () => {});
    return () => { gone = true; };
  }, []);
  return account;
}
