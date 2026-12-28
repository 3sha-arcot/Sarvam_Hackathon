"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Candidate, Proposal } from "@/contracts/extras";
import type { AppState, TaskDraft, Task } from "@/contracts/types";
import { AddPromise } from "./AddPromise";
import { api, openBoard, problemIn } from "./api";
import { Board, inTrouble, type OnAct } from "./Board";
import { CallDialog } from "./CallDialog";
import { ChainMap } from "./ChainMap";
import { Dialog } from "./Dialog";
import { DateLeaf, Leaf } from "./Leaf";
import { Icon } from "./icons";
import { ADD } from "./JumpList";
import { taskIn } from "./outcomes";
import { useSlow, useWorkspace } from "./hooks";
import { RoomButton } from "./RoomDoor";
import { Shell } from "./Shell";
import { nextDay, nothingToday } from "./story";
import { TaskDialog } from "./TaskDialog";
import { Briefing, NewYear, Teammate, ToCheck, TopBlocker, WhatHelped } from "./TodayPanel";
import { Recovery } from "./Recovery";
import { Answered, LinkDialog, ShareMessage } from "./Replies";
import type { Replies } from "@/core/reply-types";
import { thanks } from "@/core/reply-words";
import { UI } from "./ui-words";
import { calendarDate, htmlLanguage, MESSAGES } from "./messages";
import { T, useChoice } from "./Locale";
import { useAccount } from "./account";
import { Pet } from "./pet/Pet";
import { useAnswered } from "./pet/store";
import { PetSync } from "./pet/sync";
import { useWide } from "./use-look";

const TOO_LONG = 30_000;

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
  const [kept, setKept] = useState<Task | null>(null); // someone finished in time
  const [answered, setAnswered] = useState<string | null>(null);
  const [map, setMap] = useState(false);
  const [workspace, setWorkspace] = useWorkspace(state !== null);
  const [replies, setReplies] = useState<Replies | null>(null);
  const [linking, setLinking] = useState<{ id: string; proposed?: string } | null>(null);
  const signedIn = !!useAccount()?.user; // then your own board is saved, and leaving it loses nothing
  const wide = useWide(); // on a phone the pet would sit on top of the tasks. It has its own page
  const lang = useChoice() ?? workspace?.uiLang ?? "en-IN";
  const msg = MESSAGES[lang];
  const extras = workspace?.features.document.why !== "This isn't set up here yet." ? workspace : null;

  useEffect(() => { openBoard().then(setState, (err) => setProblem(problemIn(err))); }, []);
  useAnswered(state?.tasks);
  const boardOpen = state !== null;
  useEffect(() => {
    if (boardOpen) api<{ candidates: Candidate[] }>("/api/intake/inbox").then(({ candidates }) =>
      setInbox(candidates.filter((c) => c.state === "pending").length), () => {});
  }, [boardOpen]);
  const replyRequest = useRef(0);
  const pendingLinks = (replies?.sent.length ?? 0) > 0;
  function readReplies() {
    const request = ++replyRequest.current;
    return api<Replies>("/api/replies").then(data => {
      if (request === replyRequest.current) setReplies(data);
    }, () => {});
  }
  useEffect(() => {
    if (!pendingLinks) return;
    let cancelled = false;
    let delay = 5000;
    let timer = window.setTimeout(poll, delay);
    async function poll() {
      if (!document.hidden) {
        await readReplies();
        delay = Math.min(60000, delay + 5000);
      }
      if (!cancelled) timer = window.setTimeout(poll, delay);
    }
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [pendingLinks]);
  useEffect(() => { // an answer can arrive while you're away, so look again when you come back
    if (!boardOpen) return;
    readReplies();
    const back = () => { readReplies(); api("/api/state").then(setState, () => {}); };
    addEventListener("focus", back);
    return () => removeEventListener("focus", back);
  }, [boardOpen]);
  useEffect(() => { // the jump list can open "Add a promise" from anywhere
    const add = () => setAdding(true);
    window.addEventListener(ADD, add);
    if (location.hash === "#add") { add(); history.replaceState(null, "", "/board"); }
    return () => window.removeEventListener(ADD, add);
  }, []);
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
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Nobody should look at grey buttons for ever. It may still have worked, so the board is what tells.
    const late = new Promise<never>((_ok, no) => {
      timer = setTimeout(() => no(new Error("This is taking too long. Reload the board to see if it worked.")), TOO_LONG);
    });
    try {
      setState(await Promise.race([work(), late]));
      setProblem("");
    } catch (err) {
      setProblem(problemIn(err));
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  const slow = useSlow(busy || (!state && !problem));

  const act: OnAct = (task, what, text, draftId) => {
    if (what === "call" || what === "remind") setCalling(task.id);
    else if (what === "answer") void change(async () => {
      const next = await api<AppState>(`/api/tasks/${task.id}/answer`, { text, ...(draftId && { draftId }) });
      setAnswered(task.id);
      return next;
    });
    else if (what === "unblock") void change(() => api(`/api/tasks/${task.id}/unblock`, {}));
    else void change(async () => {
      const next = await api(`/api/tasks/${task.id}/done`, { done: what === "done" });
      setKept(what === "done" && task.contactName && task.due && task.due >= next.today ? task : null);
      return next;
    });
  };
  const save = async (draft: TaskDraft) => setState(await api("/api/tasks", draft));
  const task = state && calling ? taskIn(state, calling) : undefined;
  const looking = state && open ? taskIn(state, open) : undefined;
  const linked = state && linking ? taskIn(state, linking.id) : undefined;
  const own = state?.kind === "own";
  const trouble = state && extras ? state.tasks.filter((t) => inTrouble(state, t)).length : 0;
  const jump = state && !own && nextDay(state);

  const mine = state && extras && state.tasks.length > 0;
  const story = state && jump && (
    <section aria-label="Skip ahead" className={`flex flex-col items-start gap-2.5 ${nothingToday(state) ? "sheet torn max-w-xl px-5 pt-6 pb-4" : "border-t border-line pt-5"}`}>
      <p lang="en" dir="ltr">{nothingToday(state) && <span>Nothing more to do today. </span>}<span>This is a sample story, so you can skip ahead.</span></p>
      <button className={nothingToday(state) ? "button" : "button-line"} disabled={busy}
        onClick={() => void change(() => api("/api/today", { date: jump }))}><Icon name="calendar" /><span>{msg.jump} <bdi>{calendarDate(jump, lang)}</bdi></span></button>
    </section>
  );

  return (
    <Shell here="today" workspace={workspace}>
    <main className="flex flex-1 flex-col gap-8 lg:gap-11">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-5">
        <div className="flex min-w-0 flex-1 basis-72 items-center gap-4 sm:gap-6">
          {state ? <DateLeaf key={state.today} date={state.today} className="origin-top motion-safe:animate-settle" />
            : <Leaf look="none" top="kab?" middle="…" />}
          <div className="min-w-0">
            <h1 dir="auto" className="headline text-3xl leading-none">{own ? "Who said kal?" : "Kitchen kab banega?"}</h1>
            <p className="mt-1 text-soft">{!state ? "One moment…" : own ? calendarDate(state.today, lang) : `Sample story, set on ${calendarDate(state.today, lang)}`}</p>
          </div>
        </div>
        {state && state.tasks.some((t) => t.contactId) && <RoomButton className="max-sm:hidden" />}
        {state && <button className={`${own && state.tasks.length === 0 ? "button" : "button-line"} max-sm:hidden`} lang={htmlLanguage(lang)} onClick={() => setAdding(true)}><Icon name="plus" />{UI[lang].add}</button>}
      </header>

      <div className={mine ? "grid items-start gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-20 xl:grid-cols-[minmax(0,1fr)_23rem]" : "flex flex-col gap-10"}>
        <div className="flex min-w-0 flex-col gap-9">
          <div aria-live="polite" className="sr-only">{!!replies?.waiting.length && <T k="replyIn" />}</div>
          {replies?.enabled && <Answered replies={replies} onState={setState} onDone={readReplies} />}
          {kept && (
            <section aria-label="Shukriya" className="sheet flex flex-col gap-3 px-4 py-4">
              <h2 className="headline text-2xl leading-none"><T k="thanksTitle" /></h2>
              <p dir="auto" className="font-semibold">{thanks(kept.contactName, kept.title, extras?.contacts.find((c) => c.id === kept.contactId)?.lang ?? "hi-IN")}</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <ShareMessage message={thanks(kept.contactName, kept.title, extras?.contacts.find((c) => c.id === kept.contactId)?.lang ?? "hi-IN")} />
                <button className="button-quiet" onClick={() => setKept(null)}><T k="replyNotNow" /></button>
              </div>
              <p className="text-sm text-soft"><T k="thanksWhy" /></p>
            </section>
          )}
          {answered && <WhatHelped key={answered} taskId={answered} onDone={() => setAnswered(null)} />}
          {state && <NewYear key={`${state.kind}:${state.today}`} state={state} />}
          {state && extras && <TopBlocker state={state} />}
          {state && (trouble > 0 && trouble < state.tasks.length || state.tasks.length > 1) && (
            <div className="-my-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              {state.tasks.length > 1 && <Views map={map} onPick={setMap} />}
              {trouble > 0 && trouble < state.tasks.length && !map && (
                <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="check" checked={onlyTrouble} onChange={(e) => setOnlyTrouble(e.target.checked)} />
                  <span className="pt-1">Show only what needs a look ({trouble})</span></label>
              )}
            </div>
          )}
          {state && map && state.tasks.length > 1 ? <ChainMap state={state} onOpen={extras ? (t) => setOpen(t.id) : undefined}
              onGo={(t) => { setMap(false); setTimeout(() => document.getElementById(`task-${t.id}`)?.scrollIntoView({ block: "center" })); }} />
            : state ? <Board state={state} onAct={act} busy={busy} fresh={fresh} extras={extras ? {
              ...(replies?.enabled && { links: { sent: replies.sent, open: (t: Task) => setLinking({ id: t.id }) } }),
              words: UI[lang], canSpeak: extras.features.dictate.state !== "off", onOpen: (t) => setOpen(t.id), draft, onlyTrouble: onlyTrouble && trouble > 0,
            } : undefined} />
            : !problem && <Opening />}
          {story}
          {state && state.tasks.some((t) => t.contactId) && <RoomButton className="sm:hidden" />}
          {state && <button className={`${own && state.tasks.length === 0 ? "button" : "button-line"} sm:hidden`} lang={htmlLanguage(lang)} onClick={() => setAdding(true)}><Icon name="plus" />{UI[lang].add}</button>}
        </div>

        {mine && (
          <aside aria-label="Your day" className="flex flex-col gap-9 lg:sticky lg:top-24">
            <ToCheck state={state} inbox={inbox} />
            <Recovery state={state} offers={replies?.enabled ? {
              sent: replies.sent, propose: (id, proposed) => setLinking({ id, proposed }),
            } : undefined} audioLang={extras.audioLang} open={(id) => {
              setOnlyTrouble(false);
              setMap(false);
              setTimeout(() => document.getElementById(`task-${id}`)?.scrollIntoView({ block: "center" }));
            }} />
            <Briefing state={state} workspace={extras} />
            <Teammate state={state} workspace={extras} onUse={(d) => { setMap(false); setDraft(d); setTimeout(() => document.getElementById(`task-${d.taskId}`)?.scrollIntoView({ block: "center" })); }} />
          </aside>
        )}
      </div>

      {state && (
        <div className="mt-auto flex flex-wrap items-center gap-x-7 gap-y-1 border-t border-line pt-4">
          {extras && <Link href="/inbox" className="link flex min-h-11 items-center gap-2"><Icon name="photo" size={19} className="-mt-1" />Add from a photo, PDF or chat</Link>}
          <Link href="/pet" className="link flex min-h-11 items-center gap-2"><Icon name="clock" size={19} className="-mt-1" />Meet Pakku, the calendar pet</Link>
          {signedIn && !own && <button className="link min-h-11 font-semibold" onClick={() => void change(() => api("/api/session", { kind: "own" }))}>Open my saved board</button>}
          <button className="link min-h-11 text-soft hover:text-foreground" onClick={() => setRestarting(true)}>{own ? "Go to the sample story" : "Start the story again"}</button>
        </div>
      )}

      <p role="status" className={slow ? "sticky bottom-[calc(var(--bar)+0.75rem)] z-10 self-start rounded-control bg-foreground px-5 pt-3.5 pb-2.5 font-semibold text-on-ink shadow-held" : "sr-only"}>{slow && <T k="slow" />}</p>
      {problem && (
        <div role="alert" className="sheet sticky bottom-[calc(var(--bar)+0.75rem)] z-10 flex flex-wrap items-center justify-between gap-3 p-4 shadow-held">
          <p className="pt-1 font-semibold">{problem}</p>
          <button className="button-line" disabled={busy} onClick={() => void change(openBoard)}>{state ? "Reload the board" : "Try again"}</button>
        </div>
      )}

      {state && adding && (
        <AddPromise listening={extras?.audioLang} localized={!!extras} today={state.today} read={(form) => api<TaskDraft>("/api/intake", form)} save={save} onClose={() => setAdding(false)} />
      )}
      {restarting && (
        <Dialog title="Start again?" onClose={() => setRestarting(false)}>
          <p className="mb-5">{own ? signedIn ? "Your saved board waits for you. Open it again from here or from Settings." : "The sample story replaces your board, and everything on it is deleted." : "Your board goes back to the beginning, and anything you added is gone."}</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button className="button-line" onClick={() => setRestarting(false)}>Keep my board</button>
            <button className="button" onClick={() => { setRestarting(false); void change(() => api("/api/session", { kind: "story", replace: true })); }}>Start again</button>
          </div>
        </Dialog>
      )}
      {task && (
        <CallDialog key={task.id} task={task} language={extras?.contacts.find((c) => c.id === task.contactId)?.lang} onState={setState}
          onClose={(finished) => { setCalling(null); if (!finished) void change(openBoard); }} />
      )}
      {linked && replies && state && (
        <LinkDialog initial={linking?.proposed} today={state.today} key={linked.id} task={linked} again={replies.sent.includes(linked.id)}
          onClose={() => { setLinking(null); readReplies(); void change(() => api("/api/state")); }} />
      )}
      {looking && extras && state && (
        <TaskDialog key={looking.id} state={state} task={looking} workspace={extras} onWorkspace={setWorkspace} onClose={() => setOpen(null)} />
      )}
      {!wide && state && <PetSync />}
      {wide && state && <Pet board={{ state, set: setState, add: () => setAdding(true) }} />}
    </main>
    </Shell>
  );
}

/** Two ways to see the same tasks. */
const Views = ({ map, onPick }: { map: boolean; onPick: (map: boolean) => void }) => (
  <div role="group" aria-label="How to see it" className="flex rounded-control border-[1.5px] border-line p-0.5">
    {([[false, "list", "Pages"], [true, "map", "Map"]] as const).map(([is, icon, name]) => (
      <button key={name} aria-pressed={map === is} onClick={() => onPick(is)}
        className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-[7px] px-3.5 font-semibold ${map === is ? "bg-paper shadow-pinned" : "text-soft hover:text-foreground"}`}>
        <Icon name={icon} size={18} /><span className="pt-1">{name}</span></button>
    ))}
  </div>
);

/** The shape of a chain while the board loads. */
const Opening = () => (
  <div role="status" className="[--step:0px] md:[--step:4.75rem]">
    <span className="sr-only">Opening your board…</span>
    {[0, 1].map((i) => (
      <div key={i} aria-hidden className="mb-14 flex gap-6" style={{ marginInlineStart: `calc(${i} * var(--step))` }}>
        <Leaf look="none" top=" " middle=" " className="opacity-70" />
        <div className="flex flex-1 flex-col gap-3 pt-2"><span className="skeleton h-7 w-56 max-w-full" /><span className="skeleton h-4 w-36" /></div>
      </div>
    ))}
  </div>
);
