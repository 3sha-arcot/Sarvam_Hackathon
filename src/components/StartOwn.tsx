"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AppState } from "@/contracts/types";
import { api } from "./api";
import { Dialog } from "./Dialog";
import { useAttempt } from "./hooks";

/** An empty board for real promises. It asks first if there is a board to lose. */
export function StartOwn() {
  const router = useRouter();
  const { busy, problem, attempt } = useAttempt();
  const [asking, setAsking] = useState(false);
  const start = () => attempt("One moment…", async () => { await api("/api/session", { kind: "own" }); router.push("/board"); });
  const check = () => attempt("One moment…", async () => {
    const now = await api<AppState>("/api/state").catch(() => null);
    if (now?.kind === "own") router.push("/board");
    else if (now) setAsking(true);
    else { await api("/api/session", { kind: "own" }); router.push("/board"); }
  });
  return (
    <>
      <button className="button-line sm:px-6" disabled={!!busy} onClick={() => void check()}>{busy || "Use it for my own work"}</button>
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
      {asking && (
        <Dialog title="Start your own board?" onClose={() => setAsking(false)}>
          <p className="mb-5">You get an empty board that follows today’s real date. The sample board you opened is deleted.</p>
          <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
            <button className="button-line" onClick={() => setAsking(false)}>Not now</button>
            <button className="button" disabled={!!busy} onClick={() => void start()}>Start fresh</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
