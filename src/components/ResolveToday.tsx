import { useState } from "react";
import { resolveEarlier, type Timeline } from "@/core/resolve-today";
import { margin } from "@/core/pakku";

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export function ResolveToday({ plan, date }: { plan: Timeline; date: (iso: string) => string }) {
  const [wait, setWait] = useState(0);
  const outcome = resolveEarlier(plan, wait);
  if (!outcome) return null;
  const first = plan.bars[0];
  if (first.duration === 0) return <p className="rounded-control bg-paper p-3">
    Your estimate already has <bdi className="font-semibold">{first.task.title}</bdi> finishing today. Resolving it today saves 0 days.
  </p>;
  const title = first.task.owner === "you" ? "If I answer today" : "If the blocker clears today";
  const elapsed = plan.deadline - plan.slack;
  return <section aria-label="Blocker simulation" className="grid min-w-0 gap-3 rounded-control border border-line bg-paper p-3">
    <div aria-live="polite">
      <h3 className="font-bold">{wait ? `If the blocker clears in ${days(wait)}` : title}</h3>
      <p className="text-xl font-bold text-thread-ink">{days(outcome.saved)} saved</p>
      <p className="break-words"><bdi>{first.task.question || first.task.title}</bdi></p>
    </div>
    <div className="grid gap-2">
      {[
        { label: "Current estimate", finish: plan.finish, slack: plan.slack, duration: elapsed },
        { label: "Simulation", finish: outcome.finish, slack: outcome.slack, duration: elapsed - outcome.saved },
      ].map(row => <div key={row.label}>
        <div className="flex flex-wrap justify-between gap-x-2">
          <span>{row.label}</span><strong>{date(row.finish)}</strong>
        </div>
        <div aria-hidden="true" className="relative my-1.5 h-2 rounded-full bg-line">
          <div className="h-full rounded-full bg-foreground" style={{ width: `${100 * row.duration / plan.span}%` }} />
          <div className="absolute -top-1 h-4 border-s-2 border-dashed border-thread-ink" style={{ left: `${100 * plan.deadline / plan.span}%` }} />
        </div>
        <p className="text-end text-xs text-soft">{margin(row.slack)}</p>
      </div>)}
    </div>
    <label>Resolve on <strong>{date(outcome.steps[0].after)}</strong>
      <input type="range" className="block w-full" min={0} max={first.duration} value={wait}
        aria-valuetext={date(outcome.steps[0].after)} onChange={e => setWait(Number(e.target.value))} />
    </label>
    <p>{outcome.latestResolution
      ? `Resolve by ${date(outcome.latestResolution)} to meet the target.`
      : `Even today, you’d need to save ${days(-plan.slack - first.duration)} on later steps to meet the target.`}</p>
    <details>
      <summary className="cursor-pointer font-semibold">Compare step finish dates</summary>
      <ol className="divide-y divide-line">
        {outcome.steps.map(({ task, before, after }) => <li key={task.id} className="break-words py-2">
          <bdi className="font-semibold">{task.title}</bdi>
          <p>{date(before)} → {date(after)}</p>
        </li>)}
      </ol>
    </details>
    <p className="text-xs text-soft">Only the first step changes. Later steps take the same time. This preview doesn’t edit your estimate or promises.</p>
  </section>;
}
