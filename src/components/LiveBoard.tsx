"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Candidate, Proposal } from "@/contracts/extras";
import type { AppState, TaskDraft } from "@/contracts/types";
import { AddPromise } from "./AddPromise";
import { api, openBoard, problemIn } from "./api";
import { Board, inTrouble, type OnAct } from "./Board";
import { CallDialog } from "./CallDialog";
import { Dialog } from "./Dialog";
import { DateLeaf, Leaf } from "./Leaf";
import { taskIn } from "./outcomes";
import { useWorkspace } from "./hooks";
import { Shell } from "./Shell";
import { nextDay, nothingToday } from "./story";
import { TaskDialog } from "./TaskDialog";
import { Briefing, Teammate, ToCheck, TopBlocker } from "./TodayPanel";
import { UI } from "./ui-words";
import { calendarDate, htmlLanguage, MESSAGES } from "./messages";
import { useChoice } from "./Locale";

/** Your own board, saved on the server. */
export function LiveBoard() {
  const [{ state, fresh }, setBoard] = useState<{ state: AppState | null; fresh: string[] }>({ state: null, fresh: [] });
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [calling, setCalling] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState<Proposal | null>(null);
  const [inbox, setInbox] = useState(0);
  const [onlyTrouble, setOnlyTrouble] = useState(false);
  const [workspace, setWorkspace] = useWorkspace(state !== null);
  const lang = useChoice() ?? workspace?.uiLang ?? "en-IN";
  const msg = MESSAGES[lang];
  const extras = workspace?.features.document.why !== "This isn't set up here yet." ? workspace : null;

  useEffect(() => { openBoard().then(setState, (err) => setProblem(problemIn(err))); }, []);
  const boardOpen = state !== null;
  useEffect(() => {
    if (boardOpen) api<{ candidates: Candidate[] }>("/api/intake/inbox").then(({ candidates }) =>
      setInbox(candidates.filter((c) => c.state === "pending").length), () => {});
  }, [boardOpen]);
  useEffect(() => { // a link from another page can point at a task, which wasn't there when the page opened
    if (boardOpen && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [boardOpen]);

  /** Remembers which tasks are new, so the board can show them arriving. */
  function setState(next: AppState) {
    setBoard(({ state: old }) => ({
      state: next, fresh: old ? next.tasks.filter((t) => !old.tasks.some((o) => o.id === t.id)).map((t) => t.id) : [],
    }));
  }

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

  const act: OnAct = (task, what, text, draftId) => {
    if (what === "call" || what === "remind") setCalling(task.id);
    else if (what === "answer") void change(() => api(`/api/tasks/${task.id}/answer`, { text, ...(draftId && { draftId }) }));
    else if (what === "unblock") void change(() => api(`/api/tasks/${task.id}/unblock`, {}));
    else void change(() => api(`/api/tasks/${task.id}/done`, { done: what === "done" }));
  };
  const save = async (draft: TaskDraft) => setState(await api("/api/tasks", draft));
  const task = state && calling ? taskIn(state, calling) : undefined;
  const looking = state && open ? taskIn(state, open) : undefined;
  const own = state?.kind === "own";
  const trouble = state && extras ? state.tasks.filter((t) => inTrouble(state, t)).length : 0;
  const jump = state && !own && nextDay(state);

  return (
    <Shell here="today" workspace={workspace}>
    <main className="flex flex-1 flex-col gap-8">
      <header className="flex items-center gap-4">
        {state ? <DateLeaf key={state.today} date={state.today} className="motion-safe:animate-settle" /> : <Leaf look="none" top="kab?" middle="…" />}
        <div>
          <h1 dir="auto" className="headline text-3xl leading-none">{own ? "Who said kal?" : "Kitchen kab banega?"}</h1>
          <p className="mt-1.5 text-soft">{!state ? "One moment…" : own ? calendarDate(state.today, lang) : `${lang === "en-IN" ? "Sample story, set on" : msg.sample} ${calendarDate(state.today, lang)}`}</p>
        </div>
      </header>

      {state && extras && <TopBlocker state={state} />}
      {trouble > 0 && trouble < state!.tasks.length && (
        <label className="-my-3 flex items-center gap-3"><input type="checkbox" className="size-5 accent-foreground" checked={onlyTrouble} onChange={(e) => setOnlyTrouble(e.target.checked)} />
          Show only what needs a look ({trouble})</label>
      )}
      {state ? <Board state={state} onAct={act} busy={busy} fresh={fresh} extras={extras ? {
        words: UI[lang], canSpeak: extras.features.dictate.state !== "off", onOpen: (t) => setOpen(t.id), draft, onlyTrouble: onlyTrouble && trouble > 0,
      } : undefined} />
        : !problem && <p role="status" className="text-soft">Opening your board…</p>}

      {state && jump && (
        <section aria-label="Skip ahead" className="flex flex-col items-start gap-2 border-t border-foreground/20 pt-4">
          <p lang="en" dir="ltr">{nothingToday(state) ? "Nothing more to do today. " : ""}This is a sample story, so you can skip ahead.</p>
          <button className={nothingToday(state) ? "button" : "button-line"} disabled={busy}
            onClick={() => void change(() => api("/api/today", { date: jump }))}>{msg.jump} <bdi>{calendarDate(jump, lang)}</bdi></button>
        </section>
      )}

      {state && extras && state.tasks.length > 0 && (
        <div className="flex flex-col gap-7 border-t border-foreground/20 pt-5">
          <ToCheck state={state} inbox={inbox} />
          <Briefing state={state} workspace={extras} />
          <Teammate state={state} workspace={extras} onUse={(d) => { setDraft(d); document.getElementById(`task-${d.taskId}`)?.scrollIntoView({ block: "center" }); }} />
        </div>
      )}

      {state && (
        <div className="mt-auto flex flex-col gap-4">
          <button className={own && state.tasks.length === 0 ? "button" : "button-line"} lang={htmlLanguage(lang)} onClick={() => setAdding(true)}>{UI[lang].add}</button>
          {extras && <Link href="/inbox" className="self-center underline underline-offset-4">Add from a photo, PDF or chat</Link>}
          <button className="cursor-pointer self-center text-soft underline underline-offset-4" onClick={() => setRestarting(true)}>{own ? "Go to the sample story" : "Start the story again"}</button>
        </div>
      )}

      {problem && (
        <div role="alert" className="sticky bottom-3 flex flex-col items-start gap-3 rounded-xl bg-paper p-4 shadow-[0_2px_12px_rgb(20_39_61/0.25)]">
          <p className="font-semibold">{problem}</p>
          <button className="button-line" disabled={busy} onClick={() => void change(openBoard)}>{state ? "Reload the board" : "Try again"}</button>
        </div>
      )}

      {state && adding && (
        <AddPromise localized={!!extras} today={state.today} read={(form) => api<TaskDraft>("/api/intake", form)} save={save} onClose={() => setAdding(false)} />
      )}
      {restarting && (
        <Dialog title="Start again?" onClose={() => setRestarting(false)}>
          <p className="mb-5">{own ? "The sample story replaces your board, and everything on it is deleted." : "Your board goes back to the beginning, and anything you added is gone."}</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="button-line" onClick={() => setRestarting(false)}>Keep my board</button>
            <button className="button" onClick={() => { setRestarting(false); void change(() => api("/api/session", { kind: "story", replace: true })); }}>Start again</button>
          </div>
        </Dialog>
      )}
      {task && (
        <CallDialog key={task.id} task={task} onState={setState}
          onClose={(finished) => { setCalling(null); if (!finished) void change(openBoard); }} />
      )}
      {looking && extras && state && (
        <TaskDialog key={looking.id} state={state} task={looking} workspace={extras} onWorkspace={setWorkspace} onClose={() => setOpen(null)} />
      )}
    </main>
    </Shell>
  );
}
