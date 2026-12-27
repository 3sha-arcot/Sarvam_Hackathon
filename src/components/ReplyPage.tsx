"use client";
import { useEffect, useState, type SubmitEvent } from "react";
import type { ReplyPageView } from "@/core/reply-types";
import { addDays } from "@/core/dates";
import { toLang } from "@/core/languages";
import { htmlLanguage } from "./messages";
import { labels } from "@/voice/labels";
import { RecordedReply } from "@/voice/RecordedReply";
import { api, problemIn } from "./api";
import { useAttempt } from "./hooks";
import { Mark } from "./icons";

// The person answering has never seen the app, so every line is here in Hindi and English.
const DONE: Record<Exclude<ReplyPageView["state"], "open">, [string, string]> = {
  sent: ["धन्यवाद! आपका जवाब पहुँच गया।", "Thank you, your answer is in."],
  closed: ["यह काम निपट चुका है। अब कुछ करने की ज़रूरत नहीं।", "This is sorted already. Nothing is needed."],
  expired: ["यह लिंक पुराना हो गया है।", "This link has run out."],
  stopped: ["ठीक है। आपसे दोबारा इस बारे में संपर्क नहीं किया जाएगा।", "Okay. You won't be contacted about this again."],
};

const Both = ({ hi, en }: { hi: string; en: string }) => <><span lang="hi">{hi}</span> <span lang="en" className="block text-sm text-soft">{en}</span></>;

/** What the person you're waiting for sees. */
export function ReplyPage({ token }: { token: string }) {
  const [view, setView] = useState<ReplyPageView | null>(null);
  const [gone, setGone] = useState("");
  const [text, setText] = useState("");
  const [alternative, pick] = useState("");
  const [note, setNote] = useState("");
  const [recording, setRecording] = useState(false);
  const [stopping, setStopping] = useState(false);
  const { busy, problem, attempt } = useAttempt();
  const url = `/api/reply/${encodeURIComponent(token)}`;
  useEffect(() => { api<ReplyPageView>(url).then(setView, (err) => setGone(problemIn(err))); }, [url]);
  const send = (body: object) => attempt("…", async () => { setView(await api<ReplyPageView>(url, body)); });
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (text.trim()) void send({ text: text.trim() });
  }
  const language = toLang(view?.language) ?? "hi-IN";

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <p className="flex items-center gap-2 font-semibold"><Mark />Kal Pakka</p>
      {gone && <p role="alert" className="text-lg font-bold"><Both hi="यह लिंक अब काम नहीं करता।" en={gone} /></p>}
      {!view && !gone && <p role="status" className="text-soft">एक पल… One moment…</p>}
      {view && (
        <>
          {view.sample && <p className="rounded-control border border-dashed border-line p-3 text-sm"><Both hi="यह एक नमूना कहानी है, असली काम नहीं।" en="This is a sample story, not a real job." /></p>}
          <h1 dir="auto" className="headline text-3xl leading-tight">{view.task}</h1>
          {view.state !== "open" ? <p role="status" className="sheet torn px-4 pt-5 pb-4 text-lg font-bold"><Both hi={DONE[view.state][0]} en={DONE[view.state][1]} /></p> : (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <p dir="auto" lang={htmlLanguage(language)} className="sheet torn px-4 pt-5 pb-4 text-xl leading-snug font-bold">{view.question}</p>
              {view.offer && <fieldset disabled={!!busy || recording || !!text.trim()} className="grid min-w-0 gap-3 rounded-control border border-line p-3">
                <legend className="font-semibold">Proposed · सुझाई तारीख़</legend>
                {view.offer.day >= view.offer.today && <button type="button" className="button"
                  onClick={() => void send({ date: view.offer!.day })}>हाँ · Agree to {view.offer.day}</button>}
                <label>Another date · दूसरी तारीख़
                  <input type="date" min={view.offer.today} max={addDays(view.offer.today, 60)} value={alternative}
                    onChange={e => pick(e.target.value)} className="field mt-1 w-full" />
                </label>
                <button type="button" className="button-line" disabled={!alternative}
                  onClick={() => void send({ date: alternative })}>तारीख़ भेजें · Offer {alternative || "another date"}</button>
                <p className="text-sm text-soft">These buttons send your date. To decline or explain, write or speak below.</p>
              </fieldset>}
              <label className="text-sm font-semibold" htmlFor="answer"><span lang={htmlLanguage(language)}>{language === "hi-IN" ? "आपका जवाब" : labels[language].type}</span> · Your answer</label>
              <textarea id="answer" dir="auto" rows={3} maxLength={500} required value={text} onChange={(e) => setText(e.target.value)}
                placeholder={language === "hi-IN" ? "Jaise: parso tak ho jayega" : labels[language].type} className="field -mt-2.5" />
              {note && <p className="-mt-2 text-sm text-soft">{note}</p>}
              <RecordedReply to={`${url}/listen`} language={language} words={labels[language]} disabled={!!busy} onBusy={setRecording}
                onDraft={(heard, about) => { setText(heard); setNote(about); }} />
              <button className="button" disabled={!!busy || recording || !text.trim()}><span lang={htmlLanguage(language)}>{labels[language].send}</span>{language !== "en-IN" && " · Send"}</button>
            </form>
          )}
          <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
          {view.state !== "stopped" && (
            <div className="flex flex-col items-start gap-2.5 border-t border-line pt-4">
              {stopping ? (
                <>
                  <p><Both hi="पक्का? इसके बाद इस काम के लिए आपसे संपर्क नहीं होगा।" en="Sure? You won't be contacted again. This can't be undone." /></p>
                  <div className="flex flex-wrap gap-2.5">
                    <button className="button-line" onClick={() => setStopping(false)}>नहीं · No</button>
                    <button className="button" disabled={!!busy} onClick={() => void send({ stop: true })}>हाँ · Yes, stop</button>
                  </div>
                </>
              ) : <button className="link min-h-11 text-sm text-soft" onClick={() => setStopping(true)}>मुझसे दोबारा संपर्क न करें · Don’t contact me again</button>}
            </div>
          )}
          <p className="mt-auto text-sm text-soft">Your answer goes to the person who sent you this link. Words and voice notes are read by Sarvam AI.</p>
        </>
      )}
    </main>
  );
}
