"use client";
import { useEffect, useState } from "react";
import type { AppState, TaskDraft } from "@/contracts/types";
import { AddPromise } from "./AddPromise";
import { api, openBoard, problemIn } from "./api";
import { Board, type OnAct } from "./Board";
import { CallDialog } from "./CallDialog";
import { DateLeaf, Leaf } from "./Leaf";
import { taskIn } from "./outcomes";
import { longDate } from "./words";

/** Your own board, saved on the server. */
export function LiveBoard() {
  const [state, setState] = useState<AppState | null>(null);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [calling, setCalling] = useState<string | null>(null);

  useEffect(() => { openBoard().then(setState, (err) => setProblem(problemIn(err))); }, []);

  async function change(work: () => Promise<AppState>) {
    setBusy(true);
    try {
      setState(await work());
      setProblem("");
    } catch (err) {
      setProblem(problemIn(err));
    } finally {
      setBusy(false);
    }
  }

  const act: OnAct = (task, what, text) => {
    if (what === "call" || what === "remind") setCalling(task.id);
    else if (what === "answer") void change(() => api(`/api/tasks/${task.id}/answer`, { text }));
    else void change(() => api(`/api/tasks/${task.id}/done`, { done: what === "done" }));
  };
  const save = async (draft: TaskDraft) => setState(await api("/api/tasks", draft));
  const task = state && calling ? taskIn(state, calling) : undefined;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 pt-6 pb-10">
      <header className="flex items-center gap-4">
        {state ? <DateLeaf date={state.today} /> : <Leaf look="none" top="kab?" middle="…" />}
        <div>
          <h1 className="headline text-3xl leading-none">Kitchen kab banega?</h1>
          <p className="mt-1.5 text-soft">{state ? `Sample story, set on ${longDate(state.today)}` : "Sample story"}</p>
        </div>
      </header>

      {state ? <Board state={state} onAct={act} busy={busy} />
        : !problem && <p role="status" className="text-soft">Opening your board…</p>}

      {state && <button className="button-line mt-auto" onClick={() => setAdding(true)}>Add a promise</button>}

      {problem && (
        <div role="alert" className="sticky bottom-3 flex flex-col items-start gap-3 rounded-xl bg-paper p-4 shadow-[0_2px_12px_rgb(20_39_61/0.25)]">
          <p className="font-semibold">{problem}</p>
          <button className="button-line" disabled={busy} onClick={() => void change(openBoard)}>{state ? "Reload the board" : "Try again"}</button>
        </div>
      )}

      {state && adding && (
        <AddPromise today={state.today} read={(form) => api<TaskDraft>("/api/intake", form)} save={save} onClose={() => setAdding(false)} />
      )}
      {task && (
        <CallDialog key={task.id} task={task} onState={setState}
          onClose={(finished) => { setCalling(null); if (!finished) void change(openBoard); }} />
      )}
    </main>
  );
}
