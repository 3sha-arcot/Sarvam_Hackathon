"use client";
import { useEffect, useRef, useState } from "react";
import type { CopyKey } from "./copy";
import { DateLeaf, Leaf } from "./Leaf";
import { T } from "./Locale";
import { Turn, type Tone } from "./Thread";

// The kitchen story from the sample board, one step at a time. The board really does each of these.
interface Page { is: "cabinets" | "wiring" | "switches"; day?: string; look?: "you" | "closed"; line: CopyKey; next?: Tone }
interface Step { title: CopyKey; text: CopyKey; said?: { words: string; by: CopyKey }; pages: Page[] }
const open: Page = { is: "cabinets", line: "noDate" };
const STEPS: Step[] = [
  { title: "st1", text: "st1t", said: { words: "Cabinet budhvaar tak pakka", by: "carpenter" }, pages: [{ is: "cabinets", day: "2026-12-30", line: "toldOn" }] },
  { title: "st2", text: "st2t", pages: [open] },
  { title: "st3", text: "st3t", said: { words: "Wiring hi nahi hui, main kaise lagaun?", by: "carpenter" }, pages: [{ ...open, next: "waiting" }, { is: "wiring", line: "noDate" }] },
  { title: "st4", text: "st4t", said: { words: "Switch kahan lagane hain, kisi ne bataya hi nahi", by: "electrician" },
    pages: [{ ...open, next: "you" }, { is: "wiring", line: "noDate", next: "you" }, { is: "switches", look: "you", line: "waitingFor" }] },
  { title: "st5", text: "st5t", said: { words: "Fridge ke paas, do switch", by: "you" },
    pages: [{ ...open, line: "stillOpen", next: "waiting" }, { is: "wiring", line: "stillOpen", next: "past" }, { is: "switches", look: "closed", line: "answered" }] },
  { title: "st6", text: "st6t", said: { words: "Achha, theek hai. Parso tak kar dunga.", by: "electrician" },
    pages: [{ ...open, line: "stillOpen", next: "waiting" }, { is: "wiring", day: "2027-01-02", line: "hasDay", next: "past" }, { is: "switches", look: "closed", line: "answered" }] },
];
const WHO: Record<Page["is"], CopyKey> = { cabinets: "carpenter", wiring: "electrician", switches: "you" };

/** Six steps beside one picture that follows along. It never takes over scrolling. */
export function KitchenStory() {
  const [at, setAt] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => { // the step that crosses the middle of the screen is the one you're reading
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setAt(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: "-48% 0px -48% 0px" });
    for (const step of list.current!.children) seen.observe(step);
    return () => seen.disconnect();
  }, []);
  return (
    <section aria-labelledby="story" className="mx-auto w-full max-w-[88rem] px-4 pt-20 sm:px-6 lg:px-10 lg:pt-28">
      <h2 id="story" className="title max-w-3xl"><T k="storyTitle" /></h2>
      <p className="mt-3 text-soft"><T k="storyNote" /></p>
      <div className="grid gap-x-16 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] xl:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] xl:gap-x-24">
        <ol ref={list} className="motion-reduce:lg:col-span-2 max-lg:flex max-lg:flex-col max-lg:gap-16 max-lg:pt-12">
          {STEPS.map((s, i) => (
            <li key={s.title} data-step={i} className="lg:flex lg:min-h-[66vh] lg:flex-col lg:justify-center motion-reduce:lg:grid motion-reduce:lg:min-h-0 motion-reduce:lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] motion-reduce:lg:items-center motion-reduce:lg:gap-x-24 motion-reduce:lg:border-b motion-reduce:lg:border-line motion-reduce:lg:py-16">
              <div>
              <h3 className="headline text-3xl leading-[1.02] sm:text-4xl xl:text-5xl xl:leading-[0.98]"><T k={s.title} /></h3>
              <p className="mt-3 text-lg leading-snug xl:mt-5 xl:text-xl xl:leading-snug"><T k={s.text} /></p>
              {s.said && (
                <figure className="sheet torn mt-6 w-fit max-w-full px-5 pt-6 pb-3.5">
                  <blockquote lang="hi-Latn" dir="ltr" className="text-xl leading-snug font-bold xl:text-2xl">“{s.said.words}”</blockquote>
                  <figcaption className="mt-1 text-sm text-soft"><T k={s.said.by} /></figcaption>
                </figure>
              )}
              </div>
              <div className="mt-8 lg:mt-0 lg:motion-safe:hidden"><Picture step={s} /></div>
            </li>
          ))}
        </ol>
        <div aria-hidden className="hidden lg:motion-safe:block">
          <div className="sticky top-0 flex h-svh flex-col justify-center pt-16"><Picture step={STEPS[at]} big /></div>
        </div>
      </div>
    </section>
  );
}

/** The chain as it is at this step. A page that changes is hung up again. */
function Picture({ step, big = false }: { step: Step; big?: boolean }) {
  return (
    <ol className={big ? "text-[min(2.1rem,3.05vh)] [--step:min(11rem,11vw)]" : "[--step:3.25rem]"}>
      {step.pages.map((p, i) => (
        <li key={p.is} style={{ marginInlineStart: `calc(${i} * var(--step))` }}>
          <div className="flex gap-4 sm:gap-6">
            <div className="flex flex-col">
              <div key={`${p.day}${p.look}`} className={`origin-top motion-safe:animate-settle`}>
                {p.look === "you" ? <Leaf look="you" top="Asli kal" middle="aap" className="text-[length:inherit]!" />
                  : p.look === "closed" ? <Leaf look="closed" top="Ho gaya" middle="✓" className="text-[length:inherit]!" />
                  : p.day ? <DateLeaf date={p.day} className="text-[length:inherit]!" />
                  : <Leaf look="none" top="kab?" middle="kal" className="text-[length:inherit]!" />}
              </div>
            </div>
            <div className={big ? "pt-3 text-lg" : "pt-0.5 text-base"}>
              <p className={`headline leading-tight ${big ? "text-4xl xl:text-5xl" : "text-xl"}`}><T k={p.is} /></p>
              <p className="text-soft"><T k={WHO[p.is]} /></p>
              {p.look !== "you" && <p className="mt-1 font-semibold"><T k={p.line} /></p>}
            </div>
          </div>
          {p.next && (
            <div className={big ? "h-[8vh] ps-[3.3rem]" : "h-11 ps-8"}>
              <Turn tone={p.next} always className="motion-safe:animate-grow" />
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
