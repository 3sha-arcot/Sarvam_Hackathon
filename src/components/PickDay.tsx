"use client";
import { useState } from "react";
import { addDays } from "@/core/dates";
import type { Needs } from "@/core/reply-types";
import { calendarDate } from "./messages";

export const Both = ({ hi, en }: { hi: string; en: string }) => <><span lang="hi">{hi}</span> <span lang="en" className="block text-sm text-soft">{en}</span></>;

const NEED: [Needs | null, string, string][] = [
  [null, "नहीं, सब ठीक है", "No, all fine"],
  ["you", "आपसे एक जवाब चाहिए", "I need an answer from you"],
  ["other", "किसी और का काम पहले होगा", "Someone else has to finish first"],
  ["goods", "सामान आना बाकी है", "Material hasn’t come yet"],
];
const short = (iso: string, lang: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(lang, { ...options, timeZone: "UTC", calendar: "gregory" }).format(new Date(iso + "T00:00:00Z"));

/** The person doing the work picks the day and says it as their own promise. Nothing is chosen for them. */
export function PickDay({ today, offered, disabled, onSend }: {
  today: string; offered?: string; disabled: boolean;
  onSend: (picked: { date: string; needs?: Needs; note?: string }) => void;
}) {
  const [day, setDay] = useState("");
  const [needs, setNeeds] = useState<Needs | null>(null);
  const [note, setNote] = useState("");
  const last = addDays(today, 60), good = day >= today && day <= last;
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-3 rounded-control border border-line p-3 disabled:opacity-50">
      <legend className="px-1 font-semibold"><span lang="hi">अपना दिन चुनें</span> · <span lang="en">Pick your day</span></legend>
      {offered && offered >= today && <p><Both hi={`उन्होंने पूछा है: क्या ${calendarDate(offered, "hi-IN")} तक हो सकता है?`} en={`They asked if ${calendarDate(offered, "en-IN")} is possible. You can pick any day.`} /></p>}
      <div role="group" aria-label="अपना दिन चुनें · Pick your day" className="grid grid-cols-4 gap-2">
        {week.map((d, i) => (
          <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(d)}
            className={`min-h-14 cursor-pointer rounded-control border-[1.5px] px-1 pt-1.5 pb-1 text-center leading-tight ${day === d ? "border-foreground bg-foreground text-on-ink" : "border-line bg-paper hover:border-foreground"}`}>
            <span lang="hi" className="block font-semibold">{i === 0 ? "आज" : i === 1 ? "कल" : short(d, "hi-IN", { weekday: "short" })}</span>
            <span lang="en" className="block text-xs">{short(d, "en-GB", { day: "numeric", month: "short" })}</span>
          </button>
        ))}
      </div>
      <label className="text-sm"><span lang="hi">दूसरी तारीख़</span> · <span lang="en">Another date</span>
        <input type="date" min={today} max={last} value={day} onChange={(e) => setDay(e.target.value)} className="field mt-1 w-full" />
      </label>
      {good && <>
        <fieldset className="grid min-w-0 gap-1">
          <legend className="mb-1 font-semibold"><Both hi="क्या किसी चीज़ का इंतज़ार है?" en="Are you waiting for anything first?" /></legend>
          {NEED.map(([is, hi, en]) => (
            <label key={en} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="radio" name="needs" className="check" checked={needs === is} onChange={() => setNeeds(is)} />
              <span><Both hi={hi} en={en} /></span>
            </label>
          ))}
        </fieldset>
        {needs && <label className="text-sm"><span lang="hi">क्या चाहिए? (ज़रूरी नहीं)</span> · <span lang="en">What do you need? (optional)</span>
          <input dir="auto" autoComplete="off" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} className="field mt-1 w-full"
            onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} />
        </label>}
        <p className="text-lg leading-snug font-bold"><Both hi={`मेरा वादा: यह काम ${calendarDate(day, "hi-IN")} तक हो जाएगा।`} en={`My promise: this will be done by ${calendarDate(day, "en-IN")}.`} /></p>
        <button type="button" className="button" onClick={() => onSend({ date: day, ...(needs && { needs, ...(note.trim() && { note: note.trim() }) }) })}>
          <span lang="hi">मेरा वादा भेजें</span> · <span lang="en">Send my promise</span></button>
      </>}
    </fieldset>
  );
}
