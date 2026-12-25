import type { Task } from "@/contracts/types";
import { dayName, dayNumber, monthName } from "./words";

type Look = "date" | "none" | "you" | "closed";

const STRIP: Record<Look, string> = {
  date: "bg-foreground text-background", none: "bg-blank text-white", closed: "bg-blank text-white", you: "bg-red text-white",
};
const WORD: Record<Look, string> = {
  date: "", none: "text-faint", closed: "text-faint", you: "text-red",
};

interface Props { look: Look; top: string; middle: string; bottom?: string; big?: boolean; className?: string }

/** One page of a wall calendar. The words next to it say the same thing, so screen readers skip it. */
export function Leaf({ look, top, middle, bottom, big = false, className = "" }: Props) {
  const isNumber = /^\d+$/.test(middle);
  return (
    <div aria-hidden className={`h-fit shrink-0 overflow-hidden bg-paper text-center leading-none shadow-[0_1px_0_rgb(20_39_61/0.2),0_3px_0_-1px_var(--paper),0_4px_0_-1px_rgb(20_39_61/0.2)] ${
      big ? "w-44 rounded-lg" : "w-16 rounded"} ${className}`}>
      <div className={`font-bold ${STRIP[look]} ${big ? "pt-2.5 pb-1.5 text-lg" : "pt-1.5 pb-0.5 text-[0.7rem]"}`}>{top}</div>
      <div className={`font-extrabold [font-stretch:75%] ${WORD[look]} ${
        big ? `pt-6 pb-1 ${isNumber ? "text-[6.75rem]" : "text-[5.75rem]"}` : `pt-2.5 ${isNumber ? "text-[2.35rem]" : "text-[2rem]"}`}`}>{middle}</div>
      <div className={`text-soft ${big ? "min-h-9 px-2 pb-3 text-base" : "min-h-5 pb-1 text-xs"}`}>{bottom}</div>
    </div>
  );
}

export const DateLeaf = ({ date, big, className }: { date: string; big?: boolean; className?: string }) => (
  <Leaf look="date" top={dayName(date)} middle={dayNumber(date)} bottom={monthName(date, big ? "long" : "short")} big={big} className={className} />
);

/** The page for one task: a date, no date yet, you, or finished. */
export function TaskLeaf({ task }: { task: Task }) {
  if (task.status === "done") return <Leaf look="closed" top="Ho gaya" middle="✓" />;
  if (task.status === "stopped") return <Leaf look="closed" top="Band" middle="–" />;
  if (task.owner === "you") return <Leaf look="you" top="Asli kal" middle="aap" />;
  return task.due ? <DateLeaf date={task.due} /> : <Leaf look="none" top="kab?" middle="kal" />;
}
