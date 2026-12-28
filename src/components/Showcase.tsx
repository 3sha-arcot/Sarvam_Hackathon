"use client";
import { useId, useState } from "react";
import type { Lang } from "@/contracts/extras";
import { direction, LANGUAGES, normalizeLocale } from "@/core/languages";
import type { CopyKey } from "./copy";
import { T } from "./Locale";
import { Mug } from "./Mug";
import { htmlLanguage } from "./messages";
import { RECORDED } from "./recorded";

const PAPER: { work: string; when: string; says: CopyKey; kind: string }[] = [
  { work: "Kitchen cabinets", when: "Expected 30/12/2026, subject to wiring", says: "read1", kind: "An estimate" },
  { work: "Shoe rack", when: "Pakka 02/01/2027", says: "read2", kind: "A clear promise" },
  { work: "Switch positions", when: "To be told by the customer", says: "read3", kind: "Asli kal: aap" },
];

/** Three things the kitchen story doesn't show. Each one says where its example comes from. */
export function Showcase() {
  return (
    <>
      <section aria-labelledby="reads" className="panel panel-cream"><div className="wide"><Reads /></div></section>
      <section aria-labelledby="says" className="panel panel-deep"><div className="wide"><Says /></div></section>
      <section aria-labelledby="asks" className="panel panel-cream"><div className="wide"><Remembers /></div></section>
    </>
  );
}
const Words = ({ title, text, note, id }: { title: CopyKey; text: CopyKey; note: CopyKey; id: string }) => (
  <div className="max-w-lg">
    <h2 id={id} className="title"><T k={title} /></h2>
    <p className="mt-5 text-lg leading-snug"><T k={text} /></p>
    <p className="note mt-3 text-sm"><T k={note} /></p>
  </div>
);

/** A made-up quotation. Pick a line to see what it's taken for, and why. */
function Reads() {
  const [at, setAt] = useState(0);
  const id = useId();
  return (
    <div className="grid items-center gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <Words id="reads" title="readTitle" text="readText" note="readNote" />
      <div className="leaf bill sm:-rotate-[1.4deg]">
        <p lang="en" className="headline text-3xl">Sample Woodworks</p>
        <p lang="en" className="mt-0.5 mb-5 flex justify-between gap-4 border-b-[3px] border-foreground pb-2 text-sm"><span>QUOTATION</span><span>26/12/2026</span></p>
        <div role="radiogroup" aria-labelledby="reads" className="flex flex-col">
          {PAPER.map((l, i) => (
            <label key={l.work} lang="en" className={`grid cursor-pointer gap-x-4 border-b border-line pt-3.5 pb-2.5 ps-3 pe-2 leading-snug transition-colors has-focus-visible:outline-3 sm:grid-cols-[10rem_1fr] ${at === i ? "bg-thread/20" : "hover:bg-paper-2"}`}>
              <input type="radio" name={id} className="sr-only" checked={at === i} onChange={() => setAt(i)} aria-describedby={`${id}-says`} />
              <span className="font-bold">{l.work}</span><span>{l.when}</span>
            </label>
          ))}
        </div>
        <div id={`${id}-says`} aria-live="polite" className="mt-5 min-h-24">
          <p key={at} className="motion-safe:animate-arrive"><span lang={at === 2 ? "hi-Latn" : "en"} className={`headline block text-2xl ${at === 2 ? "text-red-ink" : ""}`}>{PAPER[at].kind}</span><T k={PAPER[at].says} /></p>
        </div>
      </div>
    </div>
  );
}

/** One answer in eleven languages, exactly as Sarvam gave them. */
function Says() {
  const [lang, setLang] = useState<Lang>("hi-IN");
  const id = useId();
  const locale = normalizeLocale(lang)!;
  return (
    <div className="flex flex-col gap-10">
      <Words id="says" title="sayTitle" text="sayText" note="sayNote" />
      {/* Drawn only when it's near, so a language's font isn't fetched by someone who never scrolls here. */}
      <div className="[contain-intrinsic-size:auto_24rem] [content-visibility:auto]">
        <div className="said"><Mug who="elec" /><p translate="no" lang={htmlLanguage(lang)} dir={direction(locale)} aria-live="polite"><span key={lang} className="block motion-safe:animate-arrive">{RECORDED[lang]}</span></p></div>
        <div role="radiogroup" aria-labelledby="says" className="names mt-7 flex flex-wrap gap-2">
          {(Object.keys(RECORDED) as Lang[]).map((l) => (
            <label key={l} lang={htmlLanguage(l)} className={`flex min-h-11 cursor-pointer items-center rounded-control px-4 pt-1 font-semibold transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 ${l === lang ? "bg-thread text-[#14273d]" : "bg-white/10 hover:bg-white/20"}`}>
              <input type="radio" name={id} className="sr-only" checked={l === lang} onChange={() => setLang(l)} />{LANGUAGES[l].own}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

function Remembers() {
  return (
    <div className="grid items-center gap-x-20 gap-y-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="max-lg:order-2">
        <p lang="hi-Latn" className="ms-auto w-fit rounded-[14px_4px_14px_14px] bg-foreground px-5 pt-3.5 pb-2.5 text-xl text-on-ink">Cabinet kab tak bola tha?</p>
        <figure className="sheet relative mt-6 max-w-xl px-6 pt-8 pb-5 pe-32 sm:rotate-[0.6deg]"><Mug who="carp" className="absolute! -top-6 end-3 w-28!" />
          <blockquote lang="hi-Latn" className="text-[clamp(1.6rem,3vw,2.5rem)] leading-tight font-bold">“Cabinet budhvaar tak pakka”</blockquote>
          <figcaption className="mt-3 text-soft"><T k="askSaid" /></figcaption>
        </figure>
      </div>
      <Words id="asks" title="askTitle" text="askText" note="askNote" />
    </div>
  );
}
