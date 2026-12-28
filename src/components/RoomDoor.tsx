/* eslint-disable @next/next/no-img-element -- parts of the puppet theatre */
import Link from "next/link";
import { Icon } from "./icons";
import { Mug, PuppetPakku, puppetFor } from "./Mug";

/** Ways in to Panchayat, and its pictures. The room itself is Room.tsx. Anything with "rooms-only" hides while Panchayat is switched off. */

/** Everyone in the chain under one garland, with Pakku in the middle. */
export const Gathering = ({ className = "" }: { className?: string }) => (
  <span aria-hidden className={`gathering ${className}`}>
    <i /><Mug bare who="carp" look={14} /><PuppetPakku mood="-up" word="kab?" /><Mug bare who="elec" look={-14} />
  </span>
);

export const RoomPanel = () => (
  <section aria-labelledby="panchayat" className="panel panel-cream">
    <div className="wide grid items-center gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <div>
        <h2 id="panchayat" className="title">Panchayat</h2>
        <p className="mt-4 max-w-md text-lg leading-snug">Get everyone in the same room. An AI helps interpret replies. You review the final dates before they reach your board.</p>
        <Link href="/room" className="button mt-7 min-h-14 px-7 text-lg"><span>Sabko bulao</span><Icon name="arrow" className="flips" /></Link>
      </div>
      <Gathering className="rounded-[1.25rem] shadow-held" />
    </div>
  </section>
);

export const RoomButton = ({ className = "" }: { className?: string }) => (
  <Link href="/room" className={`rooms-only button-line ${className}`}><Icon name="chat" /><span>Sabko bulao</span></Link>
);

/** Who sits here. Seat 0 is the person whose board it is: the hand that holds the string. */
export function Portrait({ seat, name, job, className = "" }: { seat: number; name: string; job: string; className?: string }) {
  const who = puppetFor(name) ?? puppetFor(job);
  if (seat > 0 && who) return <Mug who={who} className={className} />;
  return <span aria-hidden className={`mug ${className}`}><span className="fr" /><span className="bust host">{seat === 0 ? <img src="/theatre/hand.webp" alt="" draggable={false} /> : <Icon name="user" />}</span></span>;
}
