import type { AppState, Task } from "@/contracts/types";

/** What a thread says. "you" is the only red one, and "past" no longer holds anything up. */
export type Tone = "waiting" | "you" | "past";
const COLOUR: Record<Tone, string> = { waiting: "var(--thread)", you: "var(--red)", past: "var(--soft)" };

/** The thread under a task: red only when it leads to you. */
export function toneOf(s: AppState, task: Task): Tone {
  const next = s.tasks.find((t) => t.id === task.blockedBy);
  if (!next || next.status === "done") return "past";
  const root = s.root[task.id];
  return root?.kind === "root" && s.tasks.find((t) => t.id === root.id)?.owner === "you" ? "you" : "waiting";
}

const Strand = ({ d, tone }: { d: string; tone: Tone }) => (
  <>
    <path d={d} stroke="var(--cast)" strokeWidth={3} transform="translate(3 2)" />
    <path d={d} stroke={COLOUR[tone]} strokeWidth={tone === "past" ? 1.75 : 3.25} strokeDasharray={tone === "past" ? "1 7" : undefined} />
    {tone !== "past" && <path d={d} stroke="var(--paper)" strokeWidth={1.1} strokeDasharray="1.5 5.5" opacity={0.55} />}
  </>
);

/** Thread hanging straight down from the middle of a page. */
export const Hang = ({ tone, className = "" }: { tone: Tone; className?: string }) => (
  <svg aria-hidden viewBox="0 0 10 100" preserveAspectRatio="none" className={`thread block w-2.5 ${className}`}><Strand tone={tone} d="M5 0V100" /></svg>
);
/** Thread to the next page: straight down on a phone, with some slack to the side on a wide screen. `always` steps to the side everywhere. */
export const Turn = ({ tone, always = false, className = "" }: { tone: Tone; always?: boolean; className?: string }) => (
  <span aria-hidden className={`pointer-events-none block h-full ${className}`}>
    {!always && <svg viewBox="0 0 10 100" preserveAspectRatio="none" className="thread block h-full w-2.5 -translate-x-1/2 md:hidden rtl:translate-x-1/2"><Strand tone={tone} d="M5 0C9 34 1 66 5 100" /></svg>}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`thread flips h-full w-(--step) ${always ? "block" : "hidden md:block"}`}><Strand tone={tone} d="M0 0C0 78 100 40 100 100" /></svg>
  </span>
);
