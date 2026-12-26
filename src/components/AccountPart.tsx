"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { AccountView } from "./account";
import { api } from "./api";
import { Dialog } from "./Dialog";
import { useAttempt } from "./hooks";
import { T, useWords } from "./Locale";
import { forgetPet } from "./pet/store";

/** Sign in, sign out, or delete the account. `part` is the settings screen's own frame. */
export function AccountPart({ account, part }: { account: AccountView; part: (body: ReactNode) => ReactNode }) {
  const router = useRouter();
  const { t } = useWords();
  const { busy, problem, attempt } = useAttempt();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { // read after mounting, so the page can still be prepared in advance
    const timer = setTimeout(() => setFailed(new URLSearchParams(location.search).get("signin") === "failed"), 0);
    return () => clearTimeout(timer);
  }, []);
  const leave = (path: string, method: string) => attempt("…", async () => {
    await api(path, method === "DELETE" ? {} : {}, method);
    forgetPet(); // the account's pet and reminders don't stay behind on this device
    location.assign("/"); // a full load, so nothing remembers who was signed in
  });
  const open = () => attempt("…", async () => { await api("/api/session", { kind: "own" }); router.push("/board"); });
  if (!account.enabled) return null;
  return part(
    <>
      {failed && !account.user && <p role="alert" className="font-semibold"><T k="signInFailed" /></p>}
      {account.user ? (
        <>
          <p><T k="accountYou" /> <strong><bdi>{account.user.name}</bdi></strong></p>
          <p><T k="accountKeeps" /></p>
          <div className="flex flex-wrap gap-2.5">
            <button className="button" disabled={!!busy} onClick={() => void open()}><T k="accountBoard" /></button>
            <button className="button-line" disabled={!!busy} onClick={() => void leave("/api/auth/signout", "POST")}><T k="signOut" /></button>
            <button className="button-line" disabled={!!busy} onClick={() => setAsking(true)}><T k="accountDelete" /></button>
          </div>
        </>
      ) : (
        <>
          <p><T k="accountNone" /></p>
          <a href="/api/auth/google" className="button self-start"><T k="signInWith" /></a>
        </>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
      {asking && (
        <Dialog title={t("accountDelete")} onClose={() => setAsking(false)}>
          <p className="mb-5"><T k="accountDeleteSure" /></p>
          <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
            <button className="button-line" onClick={() => setAsking(false)}><T k="accountKeep" /></button>
            <button className="button" disabled={!!busy} onClick={() => void leave("/api/account", "DELETE")}><T k="accountDelete" /></button>
          </div>
        </Dialog>
      )}
    </>,
  );
}
