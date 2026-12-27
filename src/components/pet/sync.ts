"use client";
import { useEffect } from "react";
import { mergePets, type PetCopy } from "@/core/pet-copy";
import { readAccount } from "../account";
import { api } from "../api";
import { copyOf, forgetPet, FRESH_COPY, read, save, watch } from "./store";

/** For a board that has no room to show the pet: its reminders still reach your account. */
export function PetSync() { usePetSync(); return null; }

/** Keeps Pakku the same on every device you're signed in on. A visitor's pet never leaves the browser. */
export function usePetSync() {
  useEffect(() => {
    let me: string | null = null, timer = 0, gone = false;

    async function push() {
      const s = read();
      if (!me || s.owner !== me || s.at === s.base) return;
      const got = await api<{ saved: boolean; pet: PetCopy }>("/api/account/pet", { base: s.base, pet: copyOf(s) }, "PUT").catch(() => null);
      if (!got || gone) return; // it's still here, and goes next time
      save(got.saved ? { base: got.pet.at } : { ...got.pet, base: got.pet.at } as Partial<ReturnType<typeof read>>);
    }
    async function meet(fresh: boolean) {
      const got = await readAccount(fresh).catch(() => null);
      if (gone || !got?.enabled) return;
      if (!got.user) {
        me = null;
        if (read().owner) forgetPet(); // signed out somewhere, so the account's pet goes from here
        return;
      }
      me = got.user.id;
      const s = read(), server = got.user.pet;
      const { pet, push: send } = mergePets(copyOf(s), s.owner, server, me, FRESH_COPY);
      // `at` differs from `base` when there's something to send.
      save({ ...pet, at: send ? Date.now() : pet.at, owner: me, base: server?.at ?? 0 } as Partial<ReturnType<typeof read>>);
      await push();
    }

    const changed = () => { clearTimeout(timer); timer = window.setTimeout(() => void push(), 1500); };
    const back = () => void meet(true); // something may have changed on the phone
    const stop = watch(changed);
    window.addEventListener("focus", back);
    void meet(false);
    return () => { gone = true; clearTimeout(timer); stop(); window.removeEventListener("focus", back); };
  }, []);
}
