"use client";
import { useEffect, useId, useRef, useState, type DragEvent, type SubmitEvent } from "react";
import Link from "next/link";
import type { Candidate, JobView, Lang, Source } from "@/contracts/extras";
import type { AppState } from "@/contracts/types";
import { addDays, resolveDate } from "@/core/dates";
import { SpokenReview } from "./SpokenReview";
import { api, openBoard } from "./api";
import { useAttempt, useJob, useLoaded, useWorkspace } from "./hooks";
import { Icon, type IconName } from "./icons";
import { JobLine } from "./JobLine";
import { DateLeaf, Leaf } from "./Leaf";
import { PuppetPakku } from "./Mug";
import { Shell } from "./Shell";
import { htmlLanguage } from "./messages";
import { Label, T } from "./Locale";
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
const ICON: Record<What, IconName> = { text: "chat", document: "photo", quotation: "bill", meeting: "wave" };
const KIND = {
  firm: "A clear promise", estimate: "An estimate", request: "A request", completed: "Already done?", unclear: "Not clear",
};

const SAMPLE_CHAT = [
  "Electrician (sample): Wiring kal tak pakka kar dunga.",
  "Carpenter (sample): Cabinet shayad kal tak ho jayega.",
].join("\n");

/** Put in a file or a chat, then check each thing it found. Nothing becomes a task by itself. */
export function InboxView() {
  const { data: inbox, setData, problem: broken, load } = useLoaded<Inbox>("/api/intake/inbox");
  const [workspace] = useWorkspace(inbox !== null);
  const [board, setBoard] = useState<AppState | null>(null);
  const { busy, problem, attempt } = useAttempt();
  const { job, follow, stop } = useJob(() => void load());
  const [given, setGiven] = useState<{ url: string; name: string } | null>(null); // what you just added, shown while it's being read
  useEffect(() => { openBoard().then(setBoard, () => {}); }, []);
  useEffect(() => { // pick up a job that was still going when the page was closed
    api<JobView[]>("/api/jobs").then((jobs) => {
      const going = jobs.findLast((j) => j.waitMs > 0 && ["document", "quotation", "meeting"].includes(j.kind));
      if (going) follow(going);
    }, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page opens
  }, []);

  const showReview = useRef(false);
  useEffect(() => {
    if (showReview.current) {
      showReview.current = false;
      document.getElementById("found")?.focus();
    }
  }, [inbox]);

  const pending = inbox?.candidates.filter((c) => c.state === "pending") ?? [];
  const going = !!job && job.waitMs > 0;
  return (
    <Shell here="inbox" workspace={workspace}>
      <main className="grid items-start gap-x-14 gap-y-10 lg:grid-cols-[24rem_minmax(0,1fr)] xl:gap-x-20 xl:grid-cols-[27rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-7">
        <header>
          <h1 className="title text-[clamp(2.1rem,4vw,3.2rem)]!">What did they promise?</h1>
          <p className="mt-3 text-soft">Add a photo, a PDF, a chat or a recording. You check every promise before it goes on your board.</p>
        </header>
        {inbox && board && <AddSource today={board.today} busy={!!busy || going} allowed={workspace?.features.document.state !== "off"} why={workspace?.features.document.why ?? null}
          onText={(text, saidOn) => attempt("Reading it…", async () => {
            const result = await api<Inbox>("/api/intake/many", { text, saidOn });
            showReview.current = true;
            setData(result);
          })}
          onFile={(form) => attempt("Uploading…", async () => {
            const file = form.get("file") as File;
            if (given) URL.revokeObjectURL(given.url);
            setGiven(file.type.startsWith("image/") ? { url: URL.createObjectURL(file), name: file.name } : null);
            follow(await api<JobView>("/api/intake/document", form));
          })} />}
        </div>
        <div className="flex min-w-0 flex-col gap-8">
        <div className="flex flex-col gap-3 empty:hidden">
          {busy && <p role="status" className="headline text-2xl">{busy}</p>}
          {(problem || broken) && <p role="alert" className="font-semibold">{problem || broken}</p>}
          {(going || busy) && given && ( // straight from this device, so there's nothing to download
            // eslint-disable-next-line @next/next/no-img-element
            <img src={given.url} alt={given.name} onError={(e) => { e.currentTarget.hidden = true; }} className="max-h-72 w-fit max-w-full rounded-control shadow-hung" />
          )}
          {job && <JobLine job={job} onStop={() => void stop()} />}
        </div>
        {inbox && inbox.candidates.length === 0 && !going && !busy && !problem && (
          <section aria-labelledby="none" className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-sheet border-[2.5px] border-dashed border-foreground/30 px-6 pt-6 pb-6 lg:mt-2">
            <PuppetPakku word="kahan?" className="w-40!" /><div className="min-w-0 flex-1 basis-56">
            <h2 id="none" className="headline text-2xl"><T k="found" /></h2>
            <p className="mt-1.5 max-w-md text-soft"><T k="foundNone" /></p></div>
          </section>
        )}

        {pending.length > 0 && board && (
          <section aria-labelledby="found" className="flex flex-col gap-5">
            <h2 id="found" tabIndex={-1} className="title text-[clamp(1.9rem,3vw,2.6rem)]!">Check {pending.length === 1 ? "this one" : `these ${pending.length}`}</h2>
            {workspace?.features.document.state === "sample" && inbox!.sources.some((s) => s.hasFile) && (
              <p className="-mt-2 font-semibold">Sample: Sarvam didn’t read your file. These lines are made up.</p>
            )}
            <Together key={pending.map((c) => c.id).join()} list={pending.filter(isClear)} onSaved={(state) => { if (state) setBoard(state); void load(); }} />
            {pending.map((c) => (
              <Review listening={workspace?.audioLang} key={c.id} c={c} source={inbox!.sources.find((s) => s.id === c.sourceId)} board={board}
                onSaved={(state) => { setBoard(state); void load(); }} />
            ))}
          </section>
        )}
        {inbox && pending.length === 0 && inbox.candidates.length > 0 && !going && (
          <p>Everything here is checked. <Link href="/board" className="link font-semibold">Go to today</Link></p>
        )}
        {inbox && inbox.sources.length > 0 && (
          <section aria-labelledby="files">
            <h2 id="files" className="headline mb-2 text-2xl">What you added</h2>
            <ul className="divide-y divide-line border-y border-line">
              {inbox.sources.map((s) => (
                <li key={s.id} className="flex min-h-12 items-center justify-between gap-3 pt-1">
                  <span className="min-w-0 truncate">{s.hasFile ? <a className="link" target="_blank" rel="noreferrer" href={`/api/intake/sources/${s.id}`}>{s.name}</a> : s.name}</span>
                  <button className="button-quiet min-h-11 text-soft" disabled={!!busy || going} aria-label={`Remove ${s.name}`}
                    onClick={() => void attempt("Removing…", async () => setData(await api<Inbox>(`/api/intake/sources/${s.id}`, undefined, "DELETE")))}>Remove</button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-soft">Removing a file also removes what we found in it, unless you already saved it as a task.</p>
          </section>
        )}
        </div>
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
    <fieldset className="sheet torn flex flex-col gap-3.5 px-5 pt-7 pb-5">
      <legend className="sr-only">Clear promises</legend>
      <p className="headline text-2xl">{list.length} of these are clear. Tick the ones that are right.</p>
      {list.map((c) => (
        <label key={c.id} className="flex items-start gap-3">
          <input type="checkbox" className="check mt-0.5" checked={picked.includes(c.id)} disabled={!!busy}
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

function AddSource({ today, busy, allowed, why, onText, onFile }: {
  today: string; busy: boolean; allowed: boolean; why: string | null; // why only a pasted chat works right now
  onText: (text: string, saidOn: string | null) => Promise<void>; onFile: (form: FormData) => Promise<void>;
}) {
  const id = useId();
  const [picked, setWhat] = useState<What>("document");
  const what = allowed ? picked : "text";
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
  const [over, setOver] = useState(false);
  const [held, setHeld] = useState<File | null>(null); // dropped before you agreed to share it
  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    const file = e.dataTransfer.files[0];
    if (!file || busy) return;
    if (agreed) send(file); else setHeld(file);
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <details className="rounded-sheet border border-line bg-paper px-4">
        <summary className="cursor-pointer py-3 font-semibold">Try a sample WhatsApp chat</summary>
        <div className="flex flex-col gap-3 pb-4">
          <p className="text-sm text-soft">Fictional chat · Yesterday on your board · {longDate(addDays(today, -1))}</p>
          {SAMPLE_CHAT.split("\n").map((line) => (
            <blockquote key={line} className="border-l-2 border-foreground/30 pl-3">{line}</blockquote>
          ))}
          <p className="text-sm">Who promised today? Compare “kal” with “shayad kal”. You’ll review the results before anything goes on your board.</p>
          <button type="button" className="button-line" disabled={busy} onClick={() => void onText(SAMPLE_CHAT, addDays(today, -1))}>Check sample chat</button>
        </div>
      </details>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">What do you have?</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {(Object.keys(WHAT) as What[]).filter((w) => w === "text" || allowed).map((w) => (
            <label key={w} className={`flex min-h-14 cursor-pointer items-center gap-2.5 rounded-control border-[1.5px] px-3.5 pt-1 leading-tight font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-3 ${what === w
              ? "border-foreground bg-foreground text-on-ink" : "border-line bg-paper hover:border-foreground"}`}>
              <input type="radio" name={`${id}-what`} className="sr-only" checked={what === w} onChange={() => { setWhat(w); setHeld(null); }} />
              <Icon name={ICON[w]} className="-mt-1 shrink-0" />{WHAT[w].name}
            </label>
          ))}
        </div>
        {!allowed && <p className="mt-2">Photos, PDFs and recordings: {why} You can still paste a chat.</p>}
        <p className="mt-2 text-sm text-soft"><span>{WHAT[what].help}</span> {what === "document" || what === "quotation" ? "Up to 4 MB and 10 pages." : typed ? "" : "Up to 4 MB."}</p>
      </fieldset>
      {typed && (
        <label className="text-sm font-semibold">The chat
          <textarea dir="auto" rows={6} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} className="field mt-1 font-normal"
            placeholder={"Carpenter: cabinet budhvaar tak pakka\nElectrician: wiring ka dekhte hain"} />
        </label>
      )}
      <label className="text-sm font-semibold">When was it written or said?
        <input type="date" max={today} value={saidOn} onChange={(e) => setSaidOn(e.target.value)} className="field mt-1 font-normal" />
        <span className="mt-1.5 block font-normal text-soft">“Kal” counts from this day. If you don’t know, leave it empty and we won’t guess.</span>
      </label>
      {what === "document" && (
        <label className="text-sm font-semibold">How is it written?
          <select className="field mt-1 font-normal" value={writing} onChange={(e) => setWriting(e.target.value)}>
            <option value="mixed">I’m not sure</option><option value="printed">Typed or printed</option><option value="handwritten">By hand</option>
          </select>
        </label>
      )}
      {!typed && (
        <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="check mt-0.5" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
          <span>I may share this file. It goes to Sarvam to be read, and it’s deleted here with my board within two days.</span></label>
      )}
      {typed ? <button className="button" disabled={busy || !text.trim()}>Find the promises</button> : (
        <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={`flex flex-col items-center gap-2.5 rounded-sheet border-2 border-dashed px-4 pt-5 pb-4 text-center transition-colors ${over ? "border-foreground bg-paper" : "border-foreground/35"}`}>
          <p aria-hidden className="text-sm text-soft pointer-coarse:hidden"><T k="drop" /> <T k="dropOr" /></p>
          <label className={`button w-full has-focus-visible:outline-3 ${off ? "is-off pointer-events-none" : ""}`}><Icon name={ICON[what]} />Choose a file
            <input key={what} type="file" accept={WHAT[what].accept} className="sr-only" disabled={off}
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) send(file); }} />
          </label>
          {held && (agreed ? <button type="button" className="button-line w-full" disabled={busy} onClick={() => { send(held); setHeld(null); }}><span><T k="dropRead" /> <bdi>{held.name}</bdi></span></button>
            : <p role="status" className="text-sm font-semibold"><T k="dropAsk" /> <bdi>{held.name}</bdi></p>)}
        </div>
      )}
    </form>
  );
}

function Review({ listening, c, source, board, onSaved }: { listening?: Lang; c: Candidate; source?: Source; board: AppState; onSaved: (state: AppState) => void }) {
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
    <form onSubmit={submit} className={`flex flex-col gap-4 rounded-sheet border-[1.5px] p-4 sm:p-6 ${c.kind === "firm" && due ? "border-line bg-paper" : "border-dashed border-foreground/40"}`}>
      <div className="flex gap-4 sm:gap-6">
        {due ? <DateLeaf date={due} /> : <Leaf look="none" top="kab?" middle="kal" />}
        <div className="min-w-0 pt-1">
          <p className="tag">{KIND[c.kind]}</p>
          <blockquote dir="auto" lang={proof?.language ? htmlLanguage(proof.language) : undefined} className="mt-0.5 text-xl leading-snug font-bold">“{c.draft.words}”</blockquote>
          {proof && <Proof x={proof} />}
        </div>
      </div>
      {source?.kind === "image" && proof?.box && <Picture source={source} box={proof.box} />}
      {[...c.warnings.filter((w) => !(saidOn && w.startsWith("We don't know when"))), ...c.similar.map((s) => `${s.why}: ${board.tasks.find((t) => t.id === s.taskId)?.title ?? "another task"}.`)].map((w) => (
        <p key={w} className="text-sm font-semibold">{w}</p>
      ))}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}><Label name="work" /><input dir="auto" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-1 font-normal" /></label>
        <label className={label}>Who does it<input dir="auto" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="field mt-1 font-normal" /></label>
        <label className={label}>Written or said on<input type="date" required max={board.today} value={saidOn} onChange={(e) => writtenOn(e.target.value)} className="field mt-1 font-normal" /></label>
        <label className={label}><Label name="due" /><input type="date" min={saidOn} value={due} onChange={(e) => setDue(e.target.value)} className="field mt-1 font-normal" /></label>
      </div>
      <SpokenReview preferred={listening ?? "en-IN"} name={name} title={title} due={due || null} />
      {!due && <p className="-mt-2 text-sm text-soft">No clear day. Leave it empty, and we’ll ask them.</p>}
      <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
        <button type="button" className="button-line" disabled={!!busy} onClick={() => void decide({ do: "reject" })}>Not a promise</button>
        <button className="button" disabled={!!busy}>Yes, save it</button>
      </div>
      {told ? <p className="text-sm">Thank you. That line is saved for us to look at, and it’s deleted with your board.</p> : (
        <button type="button" className="link self-start py-1.5 text-sm text-soft" disabled={!!busy}
          onClick={() => void attempt("Sending…", async () => {
            await api("/api/feedback", { about: `Read as: ${KIND[c.kind]}`, words: c.draft.words, consent: true });
            setTold(true);
          })}>We read this wrong? Send us this line</button>
      )}
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
    </form>
  );
}

/** The strip of your own picture that has the words, with a frame around them. */
function Picture({ source, box: [left, top, right, bottom] }: { source: Source; box: NonNullable<Candidate["evidence"][number]["box"]> }) {
  const [ratio, setRatio] = useState(0); // height over width
  const pc = (n: number) => `${n * 100}%`;
  const from = Math.max(0, top - 0.035), to = Math.min(1, bottom + 0.035), band = to - from;
  return (
    <figure>
      <div className="relative overflow-hidden rounded-control border-[1.5px] border-line bg-white" style={{ aspectRatio: ratio ? `1 / ${band * ratio}` : "5 / 1" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a private file behind your cookie, which next/image can't open */}
        <img src={`/api/intake/sources/${source.id}`} alt={`Your file ${source.name}. The words above are framed.`} onLoad={(e) => setRatio(e.currentTarget.naturalHeight / e.currentTarget.naturalWidth)}
          className="absolute w-full max-w-none" style={{ top: pc(-from / band) }} />
        <span aria-hidden className="absolute rounded-[3px] border-[3px] border-[#14273d]" style={{ left: pc(left), top: pc((top - from) / band), width: pc(right - left), height: pc((bottom - top) / band) }} />
      </div>
      <figcaption className="text-sm"><a className="link inline-block py-2" target="_blank" rel="noreferrer" href={`/api/intake/sources/${source.id}`}><T k="seeAll" /></a></figcaption>
    </figure>
  );
}
