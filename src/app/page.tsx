import { DisplayLanguage, Label, LocaleFrame } from "@/components/Locale";
import Link from "next/link";
import { DateLeaf, Leaf } from "@/components/Leaf";
import { StartOwn } from "@/components/StartOwn";

const HEARD = [
  { said: "Haan haan, ho jayega", then: "That isn’t a date, so it asks which day." },
  { said: "Wiring hi nahi hui", then: "It leaves the carpenter alone and asks to call the electrician." },
  { said: "Switch kahan lagane hain, bataya hi nahi", then: "It stops calling and asks you." },
];

const WAYS = [
  { step: "Put in what you have", what: "A quotation, a chat screenshot, a voice note. It finds each promise and shows you the words. You say which are right." },
  { step: "See what to do first", what: "It follows who waits for whom, and shows the one answer that frees the most work." },
  { step: "Pass it on in their language", what: "Say your answer out loud and check it. Then share it as text, sound, a page or a dubbed clip." },
];

/** Your own board needs the new tables. Read at build time, so deploy again after setting DB_EXTRAS. */
const OWN_BOARDS = process.env.NODE_ENV !== "production" || process.env.DB_EXTRAS === "1";

export default function Home() {
  return (
    <LocaleFrame>
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-14 px-5 pt-6 pb-12">
      <DisplayLanguage />
      <section className="flex flex-col gap-6 md:flex-row-reverse md:items-center md:justify-between md:pt-10">
        <div aria-hidden className="flex justify-center pt-4 pb-6 md:pr-6">
          <Leaf big look="none" top="kab?" middle="kal" className="-mr-5 -rotate-6 motion-safe:animate-settle" />
          <DateLeaf big date="2026-12-30" className="mt-5 rotate-3 [animation-delay:450ms] motion-safe:animate-settle" />
        </div>
        <div className="flex max-w-lg flex-col gap-5">
          <p className="text-lg font-bold">Kal Pakka</p>
          <h1 className="headline text-[2.9rem] leading-[0.98] md:text-7xl">“Kal ho jayega” isn&rsquo;t a date.</h1>
          <p className="text-xl leading-snug">
            Kal Pakka calls the people who said it, finds who is really holding things up, and tells you when it&rsquo;s you.
          </p>
          <div className="flex flex-col gap-2 sm:items-start">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href="/board" className="button sm:px-8"><Label name="story" /></Link>
              {OWN_BOARDS && <StartOwn />}
            </div>
            <p className="text-sm text-soft">No account needed. The kitchen story uses sample data. Calls happen in your browser, so nobody&rsquo;s phone rings.</p>
            <Link href="/game" className="font-semibold underline underline-offset-4">Or play the Bahana Challenge</Link>
          </div>
        </div>
      </section>

      {/* A recorded run, in case a live call doesn't work for someone. */}
      <section aria-labelledby="recorded" className="max-w-3xl">
        <h2 id="recorded" className="headline mb-3 text-3xl">Watch a recorded run</h2>
        <p className="mb-5">
          79 seconds, with sound. It was recorded on 26 December with sample data: the replies are typed, the waiting is cut out,
          and the narrator is an AI voice.
        </p>
        <video controls playsInline preload="none" poster="/demo.png" width={1280} height={720} className="h-auto w-full rounded-xl bg-black">
          <source src="/demo.mp4" type="video/mp4" />
          <track kind="captions" src="/demo.vtt" srcLang="en" label="English" />
          <a href="/demo.mp4">Download the video</a>
        </video>
      </section>

      <section aria-labelledby="heard">
        <h2 id="heard" className="headline mb-5 text-3xl">What it does with an excuse</h2>
        <dl className="grid gap-6 md:grid-cols-3 md:gap-10">
          {HEARD.map(({ said, then }) => (
            <div key={said} className="border-t-2 border-foreground pt-3">
              <dt className="text-xl leading-tight font-bold">“{said}”</dt>
              <dd className="mt-2">{then}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="ways">
        <h2 id="ways" className="headline mb-5 text-3xl">From a photo to an answer</h2>
        <ol className="grid gap-6 md:grid-cols-3 md:gap-10">
          {WAYS.map(({ step, what }) => (
            <li key={step} className="border-t-2 border-foreground pt-3">
              <h3 className="text-xl leading-tight font-bold">{step}</h3><p className="mt-2">{what}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="fair" className="max-w-2xl">
        <h2 id="fair" className="headline mb-3 text-3xl">Fair to the person being called</h2>
        <p>
          It says it&rsquo;s an AI and that the call is recorded, in its first sentence. It calls at most three times about one job,
          and once a day. If they ask not to be called again, it never does.
        </p>
      </section>
    </main>
    </LocaleFrame>
  );
}
