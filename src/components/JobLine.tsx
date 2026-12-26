import type { JobView } from "@/contracts/extras";

/** Where a job is, in words. Sarvam doesn't say how far it is, so neither do we. */
export function JobLine({ job, onStop }: { job: JobView | null; onStop: () => void }) {
  if (!job) return null;
  const going = job.waitMs > 0;
  return (
    <div role="status" className="flex items-center justify-between gap-3 rounded-xl bg-paper px-4 pt-3 pb-2">
      <p>{going ? `${job.step ?? "Sending it to Sarvam"}…` : job.problem ?? (job.state === "completed" ? "Ready." : "It stopped.")}
        {going && <span className="block text-sm text-soft">You can leave this page and come back.</span>}</p>
      {going && <button type="button" className="cursor-pointer text-soft underline underline-offset-4" onClick={onStop}>Stop</button>}
    </div>
  );
}
