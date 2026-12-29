import Link from "next/link";
import { DangalPanel } from "@/components/DangalDoor";
import { Icon } from "@/components/icons";
import { LocaleFrame, T } from "@/components/Locale";
import { MirrorPanel } from "@/components/MirrorDoor";
import { Mug } from "@/components/Mug";
import { PhonePanel } from "@/components/PhoneDoor";
import { Reach } from "@/components/Reach";
import { Footer, TopBar } from "@/components/Shell";
import { RoomPanel } from "@/components/RoomDoor";
import { Showcase } from "@/components/Showcase";
import { Theatre } from "@/components/theatre/Theatre";
import { ROOMS } from "./rooms";

// What this deployment has switched on. Read at build time, so deploy again after changing one.
const { NODE_ENV, DB_EXTRAS, REPLY_LINKS, ACCOUNTS, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, SARVAM_OFF = "" } = process.env;
const DEV = NODE_ENV !== "production";
const OWN_BOARDS = DEV || DB_EXTRAS === "1"; // your own board needs the new tables
const LINKS = DEV || (OWN_BOARDS && REPLY_LINKS === "1");
const TELEGRAM = DEV || (ACCOUNTS === "1" && !!TELEGRAM_BOT_TOKEN && !!TELEGRAM_WEBHOOK_SECRET);
const PHONE = !SARVAM_OFF.split(",").some((s) => ["phone", "all"].includes(s.trim()));

export default function Home() {
  return (
    <LocaleFrame>
      <TopBar />
      <main id="page" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Theatre own={OWN_BOARDS} />
        <div id="rest" className="panels">
          <DangalPanel />
          {PHONE && <PhonePanel />}
          {ROOMS && <RoomPanel />}
          <MirrorPanel />
          {LINKS && <Reach telegram={TELEGRAM} />}
          <Showcase />

          <section aria-labelledby="fair" className="panel panel-mint">
            <div className="wide">
              <h2 id="fair" className="title"><T k="fairTitle" /></h2>
              <ul className="fair">
                {(["fair1", "fair2", "fair3"] as const).map((k) => <li key={k}><span><T k={k} /></span></li>)}
              </ul>
            </div>
          </section>

          {/* A recorded run, in case a live call doesn't work for someone. */}
          <section aria-labelledby="recorded" className="panel panel-cream">
            <div className="wide grid items-center gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
              <div>
                <h2 id="recorded" className="title"><T k="runTitle" /></h2>
                <p className="mt-4 max-w-md text-soft"><T k="runText" /></p>
              </div>
              <video controls playsInline preload="none" poster="/demo.png" width={1280} height={720} className="h-auto w-full rounded-[1.25rem] border-[10px] border-[#14273d] bg-black shadow-held">
                <source src="/demo.mp4" type="video/mp4" />
                <track kind="captions" src="/demo.vtt" srcLang="en" label="English" />
                <a href="/demo.mp4"><T k="runSave" /></a>
              </video>
            </div>
          </section>

          <section aria-labelledby="dare" className="panel panel-deep pb-0! text-center">
            <div className="wide flex flex-col items-center">
              <h2 id="dare" className="title"><T k="dareTitle" /></h2>
              <p className="mt-4 max-w-xl text-lg leading-snug"><T k="dareText" /></p>
              <Link href="/game" className="button mt-7 min-h-14 px-7 text-lg"><Icon name="phone" /><span><T k="dareGo" /></span></Link>
              <div className="trio"><Mug bare who="tailor" /><Mug bare who="carp" /><Mug bare who="mech" /></div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </LocaleFrame>
  );
}
