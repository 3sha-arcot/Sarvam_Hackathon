import Link from "next/link";
import { Drift } from "@/components/Drift";
import { Calendar } from "@/components/hero/Calendar";
import { Icon } from "@/components/icons";
import { Label, LocaleFrame, T } from "@/components/Locale";
import { Reach } from "@/components/Reach";
import { Footer, TopBar } from "@/components/Shell";
import { Showcase } from "@/components/Showcase";
import { StartOwn } from "@/components/StartOwn";
import { KitchenStory } from "@/components/KitchenStory";

// What this deployment has switched on. Read at build time, so deploy again after changing one.
const { NODE_ENV, DB_EXTRAS, REPLY_LINKS, ACCOUNTS, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET } = process.env;
const DEV = NODE_ENV !== "production";
const OWN_BOARDS = DEV || DB_EXTRAS === "1"; // your own board needs the new tables
const LINKS = DEV || (OWN_BOARDS && REPLY_LINKS === "1");
const TELEGRAM = DEV || (ACCOUNTS === "1" && !!TELEGRAM_BOT_TOKEN && !!TELEGRAM_WEBHOOK_SECRET);

export default function Home() {
  return (
    <LocaleFrame>
      <Drift />
      <TopBar />
      <main id="page" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <section aria-labelledby="title" className="relative isolate -mt-16 overflow-clip pt-16 [--page:10.5rem] sm:[--page:13rem] lg:[--page:clamp(13rem,min(19vw,31vh),18.5rem)]">
          <div className="mx-auto grid w-full max-w-[88rem] items-center gap-x-10 gap-y-2 px-4 pb-10 sm:px-6 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] lg:px-10 lg:pb-14">
            <div className="flex flex-col items-start pt-8 lg:pt-0">
              <h1 id="title" className="poster"><T k="heroTitle" /></h1>
              <p className="mt-6 max-w-xl text-xl leading-snug lg:mt-8 lg:text-2xl lg:leading-snug"><T k="heroText" /></p>
              <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:mt-9">
                <Link href="/board" className="button min-h-14 px-7 text-lg"><span><Label name="story" /></span><Icon name="arrow" className="flips" /></Link>
                {OWN_BOARDS && <StartOwn />}
              </div>
              <p className="mt-4 max-w-md text-sm text-soft"><T k="heroNote" /></p>
              <Link href="/game" className="link mt-3 py-1 font-semibold"><T k="heroGame" /></Link>
            </div>
            <Calendar />
          </div>
        </section>

        <KitchenStory />
        {LINKS && <Reach telegram={TELEGRAM} />}
        <Showcase />

        {/* A recorded run, in case a live call doesn't work for someone. */}
        <section aria-labelledby="recorded" className="mx-auto grid w-full max-w-[88rem] items-end gap-x-16 gap-y-7 px-4 pt-24 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:px-10 lg:pt-36">
          <div>
            <h2 id="recorded" className="title"><T k="runTitle" /></h2>
            <p className="mt-4 max-w-md text-soft"><T k="runText" /></p>
          </div>
          <video controls playsInline preload="none" poster="/demo.png" width={1280} height={720} className="h-auto w-full rounded-sheet bg-black shadow-held">
            <source src="/demo.mp4" type="video/mp4" />
            <track kind="captions" src="/demo.vtt" srcLang="en" label="English" />
            <a href="/demo.mp4"><T k="runSave" /></a>
          </video>
        </section>

        <section aria-labelledby="fair" className="mx-auto w-full max-w-[88rem] px-4 pt-24 pb-24 sm:px-6 lg:px-10 lg:pt-36 lg:pb-36">
          <h2 id="fair" className="title max-w-2xl"><T k="fairTitle" /></h2>
          <ul className="mt-8 divide-y divide-line border-y border-line text-xl leading-snug sm:text-2xl lg:mt-12 lg:text-3xl lg:leading-snug">
            {(["fair1", "fair2", "fair3"] as const).map((k) => <li key={k} className="py-5 pt-6 lg:py-7"><T k={k} /></li>)}
          </ul>
        </section>

        <section aria-labelledby="dare" className="border-t-[3px] border-thread bg-dado text-dado-ink">
          <div className="mx-auto flex w-full max-w-[88rem] flex-col items-start gap-8 px-4 pt-16 pb-14 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-10 lg:pt-24 lg:pb-20">
            <div className="max-w-3xl">
              <h2 id="dare" className="poster"><T k="dareTitle" /></h2>
              <p className="mt-6 max-w-xl text-lg leading-snug"><T k="dareText" /></p>
            </div>
            <Link href="/game" className="button min-h-14 shrink-0 bg-thread! px-7 text-lg text-[#14273d]!"><Icon name="phone" /><span><T k="dareGo" /></span></Link>
          </div>
        </section>
      </main>
      <Footer />
    </LocaleFrame>
  );
}
