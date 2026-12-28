import type { Task } from "@/contracts/types";
import { Fit } from "./Fit";
import { dayName, dayNumber, monthName } from "./words";

type Look = "date" | "none" | "you" | "closed";

const STRIP: Record<Look, string> = {
  date: "bg-foreground text-on-ink", none: "bg-blank text-white", closed: "bg-done text-paper", you: "bg-red text-white",
};
const WORD: Record<Look, string> = {
  date: "", none: "text-faint", closed: "text-done", you: "text-red",
};

interface Props { look: Look; top: string; middle: string; bottom?: string; big?: boolean; className?: string }

/**
 * One page of a wall calendar. The words next to it say the same thing, so screen readers skip it.
 * Everything is in em, so its font size is its scale.
 */
export function Leaf({ look, top, middle, bottom, big = false, className = "" }: Props) {
  const size = /^\d+$/.test(middle) ? 2.4 : middle.length > 4 ? 1.3 : middle.length > 3 ? 1.6 : 2.05;
  return (
    <div aria-hidden dir="ltr" className={`leaf relative h-fit w-[4em] shrink-0 text-center leading-none ${big ? "text-[2.75rem]" : "text-base"} ${className}`}>
      {/* the pages under this one */}
      <span className="absolute inset-x-[0.03em] -bottom-[0.1em] top-[0.6em] rounded-[0.07em] bg-paper-2 shadow-hung" />
      <span className="absolute inset-x-[0.015em] -bottom-[0.05em] top-[0.6em] rounded-[0.07em] border-b border-line bg-paper" />
      <div className="relative overflow-hidden rounded-[0.07em] bg-paper">
        <div className={`font-bold ${STRIP[look]} ${big ? "pt-[0.24em] pb-[0.13em] text-[0.42em]" : "pt-[0.52em] pb-[0.28em] text-[0.72em]"}`}><Fit>{top}</Fit></div>
        <div className="flex h-[2.72em] items-center justify-center">
          <span className={`pt-[0.16em] font-extrabold [font-stretch:75%] ${WORD[look]}`} style={{ fontSize: `${size}em` }}><Fit>{middle}</Fit></span>
        </div>
        <div className={`text-soft ${big ? "min-h-[2.1em] px-2 pb-[0.6em] text-[0.36em]" : "min-h-[1.35em] pb-[0.2em] text-[0.74em]"}`}>{bottom}</div>
      </div>
    </div>
  );
}

export const DateLeaf = ({ date, big, className }: { date: string; big?: boolean; className?: string }) => (
  <Leaf look="date" top={dayName(date)} middle={dayNumber(date)} bottom={monthName(date, big ? "long" : "short")} big={big} className={className} />
);

/** The page for one task: a date, no date yet, you, or finished. */
export function TaskLeaf({ task, className }: { task: Task; className?: string }) {
  if (task.status === "done") return <Leaf look="closed" top="Ho gaya" middle="✓" className={className} />;
  if (task.status === "stopped") return <Leaf look="none" top="Band" middle="–" className={className} />;
  if (task.owner === "you") return <Leaf look="you" top="Asli kal" middle="aap" className={className} />;
  return task.due ? <DateLeaf date={task.due} className={className} /> : <Leaf look="none" top="kab?" middle="kal" className={className} />;
}
