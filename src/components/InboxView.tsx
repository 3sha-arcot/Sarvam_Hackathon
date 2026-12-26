"use client";
import { useEffect, useId, useState, type SubmitEvent } from "react";
import Link from "next/link";
import type { Candidate, JobView, Source } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { resolveDate } from "@/core/dates";
import { api, openBoard } from "./api";
import { useAttempt, useJob, useLoaded, useWorkspace } from "./hooks";
import { JobLine } from "./JobLine";
import { DateLeaf, Leaf } from "./Leaf";
import { Shell } from "./Shell";
import { htmlLanguage } from "./messages";
import { Label } from "./Locale";
import { Proof } from "./TaskDialog";
import { longDate } from "./words";

interface Inbox { sources: Source[]; candidates: Candidate[] }
type What = "text" | "document" | "quotation" | "meeting";
const WHAT: Record<What, { name: string; help: string; accept?: string }> = {
  text: { name: "Pasted chat", help: "Copy a chat and paste it here." },
  document: { name: "Photo or PDF", help: "A chat screenshot, a handwritten note or a PDF.", accept: "image/png,image/jpeg,application/pdf" },
  quotation: { name: "Quotation or bill", help: "Reads the seller, the work and the delivery days as fields.", accept: "image/png,image/jpeg,application/pdf" },
  meeting: { name: "Long recording", help: "Several people talking. We’ll mark them Speaker 1, Speaker 2.", accept: "audio/wav,audio/mpeg,audio/mp4,audio/ogg" },
};
const KIND = {
  firm: "A clear promise", estimate: "An estimate", request: "A request", completed: "Already done?", unclear: "Not clear",
};

/** Put in a file or a chat, then check each thing it found. Nothing becomes a task by itself. */
export function InboxView() {
  const { data: inbox, setData, problem: broken, load } = useLoaded<Inbox>("/api/intake/inbox");
  const [workspace] = useWorkspace(inbox !== null);
  const [board, setBoard] = useState<AppState | null>(null);
  const { busy, problem, attempt } = useAttempt();
  const { job, follow, stop } = useJob(() => void load());
  useEffect(() => { openBoard().then(setBoard, () => {}); }, []);
  useEffect(() => { // pick up a job that was still going when the page was closed
    api<JobView[]>("/api/jobs").then((jobs) => {
      const going = jobs.findLast((j) => j.waitMs > 0 && ["document", "quotation", "meeting"].includes(j.kind));
      if (going) follow(going);
    }, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  const pending = inbox?.candidates.filter((c) => c.state === "pending") ?? [];
  const going = !!job && job.waitMs > 0;
  return (
    <Shell here="inbox" workspace={workspace}>
      <main className="flex flex-col gap-8">
        <header>
          <h1 className="headline text-3xl leading-none">What did they promise?</h1>
          <p className="mt-1.5 text-soft">Add a photo, a PDF, a chat or a recording. You check every promise before it goes on your board.</p>
        </header>
        {inbox && board && <AddSource today={board.today} busy={!!busy || going} allowed={workspace?.features.document.state !== "off"}
          onText={(text, saidOn) => attempt("Reading it…", async () => setData(await api<Inbox>("/api/intake/many", { text, saidOn })))}
          onFile={(form) => attempt("Uploading…", async () => follow(await api<JobView>("/api/intake/document", form)))} />}
        <p role="status" className="empty:hidden">{busy}</p>
        <p role="alert" className="font-semibold empty:hidden">{problem || broken}</p>
        {job && <JobLine job={job} onStop={() => void stop()} />}

        {pending.length > 0 && board && (
          <section aria-labelledby="found" className="flex flex-col gap-4">
            <h2 id="found" className="headline text-2xl">Check {pending.length === 1 ? "this one" : `these ${pending.length}`}</h2>
            {workspace?.features.document.state === "sample" && inbox!.sources.some((s) => s.hasFile) && (
              <p className="-mt-2 font-semibold">Sample: Sarvam didn’t read your file. These lines are made up.</p>
            )}
            <Together key={pending.map((c) => c.id).join()} list={pending.filter(isClear)} onSaved={(state) => { if (state) setBoard(state); void load(); }} />
            {pending.map((c) => (
              <Review key={c.id} c={c} source={inbox!.sources.find((s) => s.id === c.sourceId)} board={board}
                onSaved={(state) => { setBoard(state); void load(); }} />
            ))}
          </section>
        )}
        {inbox && pending.length === 0 && inbox.candidates.length > 0 && !going && (
          <p>Everything here is checked. <Link href="/board" className="font-semibold underline underline-offset-4">Go to today</Link></p>
        )}
        {inbox && inbox.sources.length > 0 && (
          <section aria-labelledby="files">
            <h2 id="files" className="mb-1 text-lg font-bold">What you added</h2>
            <ul className="flex flex-col gap-1">
              {inbox.sources.map((s) => (
                <li key={s.id} className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate">{s.hasFile ? <a className="underline underline-offset-4" target="_blank" rel="noreferrer" href={`/api/intake/sources/${s.id}`}>{s.name}</a> : s.name}</span>
                  <button className="cursor-pointer text-soft underline underline-offset-4" disabled={!!busy || going} aria-label={`Remove ${s.name}`}
                    onClick={() => void attempt("Removing…", async () => setData(await api<Inbox>(`/api/intake/sources/${s.id}`, undefined, "DELETE")))}>Remove</button>
                </li>
              ))}
            </ul>
            <p className="mt-1 text-sm text-soft">Removing a file also removes what we found in it, unless you already saved it as a task.</p>
          </section>
        )}
      </main>
    </Shell>
  );
}

/** Clear enough to save without changing anything: a promise with a day, a name, and nothing to warn about. */
const isClear = (c: Candidate) => c.kind === "firm" && c.saidOnKnown && !!c.draft.due && !!c.draft.title && !!c.draft.contactName
  && c.warnings.length + c.similar.length === 0;

/** Saves the clear ones you tick, one after another. Each goes through the same checks as saving it alone. */
function Together({ list, onSaved }: { list: Candidate[]; onSaved: (state: AppState | null) => void }) {
  const { busy, problem, attempt } = useAttempt();
  const [picked, setPicked] = useState<string[]>([]);
  if (list.length < 2) return null;
  const save = () => attempt("Saving…", async () => {
    let state: AppState | null = null;
    try {
      for (const { id, version, draft: d } of list.filter((c) => picked.includes(c.id))) {
        state = await api(`/api/intake/candidates/${id}`, { do: "accept", version, title: d.title, contactName: d.contactName, saidOn: d.saidOn, due: d.due });
      }
    } finally { if (state) onSaved(state); } // if one fails, the ones before it are saved
  });
  return (
    <fieldset className="flex flex-col gap-3 rounded-2xl bg-paper p-4">
      <legend className="sr-only">Clear promises</legend>
      <p className="text-lg font-bold">{list.length} of these are clear. Tick the ones that are right.</p>
      {list.map((c) => (
        <label key={c.id} className="flex items-start gap-3">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-foreground" checked={picked.includes(c.id)} disabled={!!busy}
            onChange={(e) => setPicked(e.target.checked ? [...picked, c.id] : picked.filter((id) => id !== c.id))} />
          <span><span className="font-semibold">{c.draft.title}, {c.draft.contactName}, {longDate(c.draft.due!)}</span>
            <span className="block text-sm text-soft">“{c.draft.words}”</span></span>
        </label>
      ))}
      <button type="button" className="button" disabled={!!busy || picked.length === 0} onClick={() => void save()}>
        {busy || (picked.length ? `Save ${picked.length === 1 ? "this one" : `these ${picked.length}`}` : "Save the ticked ones")}</button>
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </fieldset>
  );
}

function AddSource({ today, busy, allowed, onText, onFile }: {
  today: string; busy: boolean; allowed: boolean;
  onText: (text: string, saidOn: string | null) => Promise<void>; onFile: (form: FormData) => Promise<void>;
}) {
  const id = useId();
  const [what, setWhat] = useState<What>(allowed ? "document" : "text");
  const [text, setText] = useState("");
  const [saidOn, setSaidOn] = useState("");
  const [writing, setWriting] = useState("mixed");
  const [agreed, setAgreed] = useState(false);
  const typed = what === "text";
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (text.trim()) void onText(text.trim(), saidOn || null);
  }
  function send(file: File) {
    const form = new FormData();
    form.set("file", file);
    for (const [k, v] of Object.entries({ what, writing, saidOn, consent: "yes" })) form.set(k, v);
    void onFile(form);
  }
  const off = busy || !agreed;
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">What do you have?</legend>
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(WHAT) as What[]).filter((w) => w === "text" || allowed).map((w) => (
            <label key={w} className={`cursor-pointer rounded-xl border-[1.5px] px-4 pt-3 pb-2 text-center font-semibold has-focus-visible:outline-3 ${what === w
              ? "border-foreground bg-foreground text-background" : "border-foreground/30"}`}>
              <input type="radio" name={`${id}-what`} className="sr-only" checked={what === w} onChange={() => setWhat(w)} />{WHAT[w].name}
            </label>
          ))}
        </div>
        <p className="mt-1.5 text-sm text-soft">{WHAT[what].help}{!typed && " Up to 4 MB"}{what === "document" || what === "quotation" ? " and 10 pages." : typed ? "" : "."}</p>
      </fieldset>
      {typed && (
        <label className="text-sm font-semibold">The chat
          <textarea dir="auto" rows={5} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} className="field mt-1 font-normal"
            placeholder={"Carpenter: cabinet budhvaar tak pakka\nElectrician: wiring ka dekhte hain"} />
        </label>
      )}
      <label className="text-sm font-semibold">When was it written or said?
        <input type="date" max={today} value={saidOn} onChange={(e) => setSaidOn(e.target.value)} className="field mt-1 font-normal" />
        <span className="mt-1 block font-normal text-soft">“Kal” counts from this day. If you don’t know, leave it empty and we won’t guess.</span>
      </label>
      {what === "document" && (
        <label className="text-sm font-semibold">How is it written?
          <select className="field mt-1 font-normal" value={writing} onChange={(e) => setWriting(e.target.value)}>
            <option value="mixed">I’m not sure</option><option value="printed">Typed or printed</option><option value="handwritten">By hand</option>
          </select>
        </label>
      )}
      {!typed && (
        <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-foreground" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>I may share this file. It goes to Sarvam to be read, and it’s deleted here with my board within two days.</span></label>
      )}
      {typed ? <button className="button" disabled={busy || !text.trim()}>Find the promises</button> : (
        <label className={`button has-focus-visible:outline-3 ${off ? "pointer-events-none opacity-50" : ""}`}>Choose a file
          <input key={what} type="file" accept={WHAT[what].accept} className="sr-only" disabled={off}
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) send(file); }} />
        </label>
      )}
    </form>
  );
}

function Review({ c, source, board, onSaved }: { c: Candidate; source?: Source; board: AppState; onSaved: (state: AppState) => void }) {
  const { busy, problem, attempt } = useAttempt();
  const [title, setTitle] = useState(c.draft.title);
  const [name, setName] = useState(c.draft.contactName ?? "");
  const [saidOn, setSaidOn] = useState(c.saidOnKnown ? c.draft.saidOn : "");
  const [due, setDue] = useState(c.draft.due ?? "");
  /** Once you say when it was written, "budhvaar" is a real day. An estimate or a request still has none. */
  function writtenOn(day: string) {
    setSaidOn(day);
    if (c.kind === "firm" && !c.saidOnKnown) setDue((day && resolveDate(c.draft.day, day)) || "");
  }
  const [told, setTold] = useState(false);
  const [proof] = c.evidence;
  const decide = (body: object) => attempt("Saving…", async () => onSaved(await api(`/api/intake/candidates/${c.id}`, { version: c.version, ...body })));
  function submit(e: SubmitEvent) {
    e.preventDefault();
    void decide({ do: "accept", title: title.trim(), contactName: name.trim(), saidOn: saidOn || board.today, due: due || null });
  }
  const label = "text-sm font-semibold";
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-2xl border-[1.5px] border-foreground/20 p-4">
      <div className="flex gap-4">
        {due ? <DateLeaf date={due} /> : <Leaf look="none" top="kab?" middle="kal" />}
        <div className="min-w-0 pt-1">
          <p className="text-sm font-semibold">{KIND[c.kind]}</p>
          <blockquote dir="auto" lang={proof?.language ? htmlLanguage(proof.language) : undefined} className="text-lg leading-snug font-bold">“{c.draft.words}”</blockquote>
          {proof && <Proof x={proof} />}
        </div>
      </div>
      {source?.kind === "image" && proof?.box && <Picture source={source} box={proof.box} />}
      {[...c.warnings.filter((w) => !(saidOn && w.startsWith("We don't know when"))), ...c.similar.map((s) => `${s.why}: ${board.tasks.find((t) => t.id === s.taskId)?.title ?? "another task"}.`)].map((w) => (
        <p key={w} className="border-l-4 border-foreground/40 pl-3 text-sm">{w}</p>
      ))}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={label}><Label name="work" /><input dir="auto" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-1 font-normal" /></label>
        <label className={label}>Who does it<input dir="auto" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="field mt-1 font-normal" /></label>
        <label className={label}>Written or said on<input type="date" required max={board.today} value={saidOn} onChange={(e) => writtenOn(e.target.value)} className="field mt-1 font-normal" /></label>
        <label className={label}><Label name="due" /><input type="date" min={saidOn} value={due} onChange={(e) => setDue(e.target.value)} className="field mt-1 font-normal" /></label>
      </div>
      {!due && <p className="-mt-2 text-sm text-soft">No clear day. Leave it empty, and we’ll ask them.</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="button-line" disabled={!!busy} onClick={() => void decide({ do: "reject" })}>Not a promise</button>
        <button className="button" disabled={!!busy}>Yes, save it</button>
      </div>
      {told ? <p className="text-sm">Thank you. That line is saved for us to look at, and it’s deleted with your board.</p> : (
        <button type="button" className="cursor-pointer self-start text-sm text-soft underline underline-offset-4" disabled={!!busy}
          onClick={() => void attempt("Sending…", async () => {
            await api("/api/feedback", { about: `Read as: ${KIND[c.kind]}`, words: c.draft.words, consent: true });
            setTold(true);
          })}>We read this wrong? Send us this line</button>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </form>
  );
}

/** Your own picture, with a frame around the words. */
function Picture({ source, box: [left, top, right, bottom] }: { source: Source; box: NonNullable<Candidate["evidence"][number]["box"]> }) {
  const pc = (n: number) => `${n * 100}%`;
  return (
    <details>
      <summary className="cursor-pointer text-sm underline underline-offset-4">Show where it says that</summary>
      <div className="relative mt-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- a private file behind your cookie, which next/image can't open */}
        <img src={`/api/intake/sources/${source.id}`} alt={`Your file ${source.name}. The words above are framed.`} className="w-full rounded-lg" />
        <span aria-hidden className="absolute border-[3px] border-[#14273d] bg-[#14273d]/10" style={{ left: pc(left), top: pc(top), width: pc(right - left), height: pc(bottom - top) }} />
      </div>
    </details>
  );
}
