/* eslint-disable @next/next/no-img-element -- parts of a puppet, laid over one another in percentages */
import type { CSSProperties } from "react";

type Who = "carp" | "elec" | "tailor" | "mech";
/** Which puppet plays someone, from their job. A person we only know by name has no face here. */
export function puppetFor(name: string | null | undefined): Who | null {
  if (!name) return null;
  if (/carpenter|mason|painter/i.test(name)) return "carp";
  if (/electric|bijli/i.test(name)) return "elec";
  if (/tailor|darzi/i.test(name)) return "tailor";
  if (/mechanic|plumber|technician/i.test(name)) return "mech";
  return null;
}
const HEADS = { carp: "carp-head", elec: "elec-head", tailor: "tailor-head", mech: "mech-head" } as const;
const BODIES = { carp: "carp-body", elec: "elec-body", tailor: "tailor-body", mech: "mech-body" } as const;

/** A puppet's face, in a brass frame or on its own. It only repeats the name beside it, so screen readers skip it. */
export function Mug({ who, joy = false, bare = false, look = 0, className = "" }: { who: Who; joy?: boolean; bare?: boolean; look?: number; className?: string }) {
  const eyes = who === "carp" || who === "elec";
  const doll = (
    <span className="doll">
      <img className="bd" src={`/theatre/${BODIES[who]}.webp`} alt="" loading="lazy" draggable={false} />
      <img src={`/theatre/${HEADS[who]}${joy && eyes ? "-joy" : ""}.webp`} alt="" loading="lazy" draggable={false} />
      {!(joy && eyes) && ["", "r"].map((side) => <i key={side} className={`eye ${side}`} style={{ "--ex": `${look}%` } as CSSProperties}><img src="/theatre/pupil.webp" alt="" loading="lazy" /></i>)}
    </span>
  );
  return <span aria-hidden className={`mug ${bare ? "bare" : ""} ${className}`}>{bare ? doll : <><span className="fr" /><span className="bust">{doll}</span></>}</span>;
}

/** Pakku as the puppet it is in the theatre. The pet you can dress is drawn in pet/Creature.tsx. */
export const PuppetPakku = ({ mood = "", word, className = "" }: { mood?: "" | "-up" | "-nervous" | "-you"; word?: string; className?: string }) => (
  <span aria-hidden className={`pk ${className}`}><img src={`/theatre/pakku${mood}.webp`} alt="" loading="lazy" draggable={false} />{word && <b>{word}</b>}</span>
);
