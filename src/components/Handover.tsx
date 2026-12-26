"use client";
import { useEffect, useState } from "react";
import type { Artifact, JobView, Lang, Workspace } from "@/contracts/extras";
import type { Task } from "@/contracts/types";
import { useWords } from "./Locale";
import { htmlLanguage } from "./messages";
import { LANGUAGES, capability, normalizeLocale } from "@/core/languages";
import { api } from "./api";
import { useAttempt, useJob } from "./hooks";
import { Icon } from "./icons";
import { JobLine } from "./JobLine";
import { Player } from "./Player";
import { LangPicker } from "./LangPicker";

const MAX_CLIP_SECONDS = 30;
/** How long a clip is. Rejects something the browser can't open. */
const lengthOf = (file: File) => new Promise<number>((done, fail) => {
  const player = document.createElement("video");
  const url = URL.createObjectURL(file);
  const end = (work: () => void) => () => { URL.revokeObjectURL(url); work(); };
  player.preload = "metadata";
  player.onloadedmetadata = end(() => (Number.isFinite(player.duration) ? done(player.duration) : fail(new Error("We can’t tell how long that clip is. Try an MP4."))));
  player.onerror = end(() => fail(new Error("We can’t open that clip. Try an MP4.")));
  player.src = url;
});

const MATCHES = ["Every number, name and place is the same", "Every “don’t” is still there", "The subtitles say what the voice says"];

/** Your clip, before it goes anywhere. */
const ClipCheck = ({ clip, busy, onSend, onDrop }: { clip: { file: File; url: string }; busy: boolean; onSend: () => void; onDrop: () => void }) => (
  <div className="sheet flex flex-col gap-3 p-3">
    {clip.file.type.startsWith("audio/") ? <Player src={clip.url} label="Your clip" />
      : <video controls playsInline src={clip.url} aria-label="Your clip" className="max-h-72 w-full rounded-control bg-black" />}
    <div className="grid gap-2.5 min-[22rem]:grid-cols-2">
      <button type="button" className="button-line" disabled={busy} onClick={onDrop}>Choose again</button>
      <button type="button" className="button" disabled={busy} onClick={onSend}>Dub this clip</button>
    </div>
  </div>
);

/** Your approved answer, ready to pass on in their language. You send it yourself. */
export function Handover({ task, lang: first, workspace }: { task: Task; lang: Lang; workspace: Workspace }) {
  const [lang, setLang] = useState(first);
  const [text, setText] = useState<{ text: string; back: string; warnings: string[]; sample: boolean } | null>(null);
  const [audio, setAudio] = useState<Artifact | null>(null);
  const [copied, setCopied] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [from, setFrom] = useState<Lang>("hi-IN");
  const [clip, setClip] = useState<{ file: File; url: string } | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);
  const { busy, problem, attempt } = useAttempt();
  const doc = useJob(() => {});
  const dub = useJob(() => {});
  const words = `${task.title}: ${task.answer}`;
  const { msg } = useWords();
  const f = workspace.features;
  const tts = capability(normalizeLocale(lang)!, "tts").documented;
  const dubbing = capability(normalizeLocale(lang)!, "dubbing").documented;
  const shown = text?.text ?? words;
  const pick = (l: Lang) => { setLang(l); setText(null); setAudio(null); setCopied(false); setClip(null); setAgreed(false); };

  const send = (file: File) => attempt("Sending your clip…", async () => {
    if (file.size > 4_000_000) throw new Error("That clip is too big. Please keep it under 4 MB.");
    const seconds = await lengthOf(file);
    if (seconds > MAX_CLIP_SECONDS) throw new Error("Please keep the clip under 30 seconds.");
    const form = new FormData();
    for (const [k, v] of Object.entries({ taskId: task.id, from, to: lang, seconds: String(Math.max(1, Math.ceil(seconds))), consent: "yes" })) form.set(k, v);
    form.set("file", file);
    setChecked([]);
    dub.follow(await api<JobView>("/api/media/dub", form));
    setClip(null);
  });
  const video = dub.job?.files.find((x) => x.type === "video");
  const sound = dub.job?.files.find((x) => x.type === "audio");
  const subtitles = dub.job?.files.find((x) => x.type === "subtitles");
  const document_ = doc.job?.files.find((x) => x.type === "document");

  return (
    <div className="flex flex-col gap-4">
      <LangPicker label="Their language" value={lang} onPick={pick} disabled={!!busy} />
      <div className="sheet torn px-5 pt-6 pb-4">
        <p dir="auto" lang={text ? htmlLanguage(lang) : undefined} className="text-xl leading-snug font-bold">{shown}</p>
        <p className="mt-1 text-sm text-soft">{!text ? "Your approved words." : text.sample ? "Sample: this isn’t a real translation." : `Translated into ${LANGUAGES[lang].name} by Sarvam. Your words were: ${words}`}</p>
        {text?.back && <p className="mt-1 text-sm font-semibold">Turned back into your language, it says: {text.back} If that isn’t what you meant, change your words.</p>}
        {text?.warnings.map((w) => <p key={w} className="mt-1 text-sm font-semibold">{w}</p>)}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {f.translate.state !== "off" && !text && (
          <button className="button" disabled={!!busy} onClick={() => void attempt("Translating…", async () => setText(await api("/api/language", { taskId: task.id, to: lang })))}>Translate</button>
        )}
        <button className="button-line" onClick={() => void navigator.clipboard.writeText(shown).then(() => setCopied(true), () => {})}><Icon name={copied ? "check" : "copy"} />{copied ? "Copied" : "Copy the words"}</button>
        {!tts && <p className="text-sm text-soft">{msg.textOnly} · {LANGUAGES[lang].own}</p>}
        {tts && f.speech.state !== "off" && !audio && (
          <button className="button-line" disabled={!!busy} onClick={() => void attempt("Making the sound…", async () => {
            const made = await api<{ audio: Artifact; back: string; warnings: string[] }>("/api/media/speak", { taskId: task.id, lang });
            setAudio(made.audio);
            setText({ text: made.audio.text, back: made.back, warnings: made.warnings, sample: made.audio.sample });
          })}><Icon name="wave" />Make it spoken</button>
        )}
        {f.translate_document.state !== "off" && !doc.job && (
          <button className="button-line" disabled={!!busy} onClick={() => void attempt("Starting…", async () =>
            doc.follow(await api<JobView>("/api/intake/translate-document", { taskId: task.id, to: lang })))}>Make a page</button>
        )}
      </div>
      {audio && (
        <div>
          <Player src={audio.url} label={`${task.title}, ${LANGUAGES[audio.language].name}`} />
          <p lang={htmlLanguage(audio.language)} className="mt-1 text-sm text-soft">{audio.sample ? "Sample: a beep, not a real voice." : audio.text}</p>
          <a href={audio.url} download={`handover-${audio.language}`} className="link inline-block py-1.5">Save the sound</a>
        </div>
      )}
      <JobLine job={doc.job} onStop={() => void doc.stop()} />
      {document_ && <a className="button-line" href={document_.url}>Save the {LANGUAGES[doc.job!.language!].name} page{doc.job!.sample ? " (sample, not translated)" : ""}</a>}

      {dubbing && f.dub.state === "off" && !dub.job && <p className="border-t border-line pt-3 text-soft">Dubbing: {f.dub.why} {f.dub.instead}</p>}
      {dubbing && (f.dub.state !== "off" || dub.job) && (
        <details className="border-t border-line pt-3">
          <summary className="py-1.5 font-semibold">Say it yourself, dubbed into {LANGUAGES[lang].name}</summary>
          <div className="mt-3 flex flex-col gap-3">
            <p className="text-soft">Record one person explaining what to do, as a video or just sound. Up to 30 seconds and 4 MB. Sarvam dubs it with a ready-made voice. We never copy yours.</p>
            <LangPicker operation="dubbing" label="Spoken in the clip" value={from} onPick={(next) => { setFrom(next); setClip(null); setAgreed(false); }} disabled={!!busy} />
            <label className="flex items-start gap-3"><input type="checkbox" className="check mt-0.5" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>Whoever speaks or can be seen agrees to this, and to the clip going to Sarvam.</span></label>
            <label className={`button-line has-focus-visible:outline-3 ${!agreed || busy || from === lang ? "is-off pointer-events-none" : ""}`}>Record or choose a clip
              <input type="file" accept="video/mp4,video/webm,audio/mp4,audio/x-m4a,.m4a,audio/mpeg,audio/wav" className="sr-only" disabled={!agreed || !!busy || from === lang}
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) setClip({ file, url: URL.createObjectURL(file) }); }} />
            </label>
            {clip && <ClipCheck clip={clip} busy={!!busy} onSend={() => void send(clip.file)} onDrop={() => setClip(null)} />}
            {from === lang && <p className="text-sm">Choose two different languages.</p>}
            <JobLine job={dub.job} onStop={() => void dub.stop()} />
            {(video || sound) && (
              <figure>
                {sound && <Player src={sound.url} label={`${task.title}, ${LANGUAGES[dub.job!.language!].name}`} />}
                {sound && subtitles && <a href={subtitles.url} download={`subtitles-${dub.job!.language}.vtt`} className="link inline-block py-1.5">Save what it says</a>}
                {video && <video controls playsInline src={video.url} className="w-full rounded-control bg-black">
                  {subtitles && <track default kind="subtitles" srcLang={htmlLanguage(dub.job!.language!)} src={subtitles.url} label={LANGUAGES[dub.job!.language!].name} />}
                </video>}
                <figcaption className="mt-1 text-sm text-soft">{dub.job!.sample ? "Sample: your own clip, not dubbed." : `Dubbed by Sarvam with a ready-made voice.`} Your approved words are what counts.</figcaption>
                {!dub.job!.sample && (
                  <fieldset className="mt-3 flex flex-col gap-2">
                    <legend className="mb-1 font-semibold">Before you pass it on, check it against: “{task.answer}”</legend>
                    {MATCHES.map((m) => (
                      <label key={m} className="flex items-start gap-3"><input type="checkbox" className="check mt-0.5" checked={checked.includes(m)}
                        onChange={(e) => setChecked(e.target.checked ? [...checked, m] : checked.filter((x) => x !== m))} /><span>{m}</span></label>
                    ))}
                    {checked.length === MATCHES.length
                      ? <a className="button" href={(video ?? sound)?.url} download={`handover-${dub.job!.language}`}>Save the {video ? "video" : "sound"}</a>
                      : <p className="text-sm text-soft">Not sure? Pass on the text or the spoken version above instead.</p>}
                  </fieldset>
                )}
              </figure>
            )}
          </div>
        </details>
      )}
      <p role="status" className="text-sm empty:hidden">{busy}</p>
      <p role="alert" className="text-sm font-semibold empty:hidden">{problem}</p>
      <p className="text-sm text-soft">Nothing is sent to anyone. You share it yourself.</p>
    </div>
  );
}
