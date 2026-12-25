"use client";
import { useState } from "react";
import type { AppState, TaskDraft } from "@/contracts/types";
import { AddPromise } from "./AddPromise";
import { Board } from "./Board";
import { SAMPLE_DRAFT } from "./fixtures";
import { DateLeaf } from "./Leaf";
import { longDate } from "./words";

/** The board on fixed sample data. Card D2 connects it to /api/state and the call panel. */
export function BoardPreview({ state: start }: { state: AppState }) {
  const [state, setState] = useState(start);
  const [adding, setAdding] = useState(false);
  const [note, setNote] = useState("");

  async function save(draft: TaskDraft) {
    const id = `added-${state.tasks.length}`;
    setState({
      ...state,
      tasks: [...state.tasks, { id, title: draft.title, owner: "contact", contactId: id, contactName: draft.contactName, status: "open",
        due: draft.due, calls: 0, lastCall: null, nudgeOk: false, blockedBy: null, question: null, answer: null }],
      promises: [...state.promises, { id, taskId: id, words: draft.words, saidOn: draft.saidOn, due: draft.due, kept: null }],
      plan: { ...state.plan, [id]: draft.due === null ? "call_them" : draft.due <= state.today ? "ask_you_if_done" : "wait" },
      root: { ...state.root, [id]: { kind: "root", id } },
    });
    setNote("Added to this preview only. It isn't saved yet.");
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-5 pt-6 pb-10">
      <header className="flex items-center gap-4">
        <DateLeaf date={state.today} />
        <div>
          <h1 className="headline text-3xl leading-none">Kitchen kab banega?</h1>
          <p className="mt-1.5 text-soft">Sample story, set on {longDate(state.today)}</p>
        </div>
      </header>
      <Board state={state} onAct={() => setNote("This is a preview with sample data, so nothing was sent.")} />
      <div className="mt-auto flex flex-col gap-3 pt-2">
        <p role="status" className="empty:hidden">{note}</p>
        <button className="button-line" onClick={() => setAdding(true)}>Add a promise</button>
      </div>
      {adding && (
        <AddPromise today={state.today} onClose={() => setAdding(false)} save={save}
          read={async (form) => ({
            ...SAMPLE_DRAFT, saidOn: String(form.get("saidOn")), due: null,
            words: `Sample reply, not read from your words: ${SAMPLE_DRAFT.words}`,
          })} />
      )}
    </main>
  );
}
