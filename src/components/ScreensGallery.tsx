"use client";
import { useState } from "react";
import { Board } from "./Board";
import { CallOutcome } from "./CallOutcome";
import { CALLED_TASK, KITCHEN, OTHERS, RESULTS } from "./fixtures";
import { whatChanged } from "./outcomes";
import { longDate } from "./words";

const NAMES: Record<keyof typeof KITCHEN | keyof typeof OTHERS, string> = {
  promised: "1. A promise for Wednesday", due: "2. Wednesday comes", broken: "3. It isn't done",
  electrician: "4. The carpenter blames the wiring", you: "5. Asli kal: aap", answered: "6. You answered",
  thursday: "7. Thursday", reminder: "A reminder they agreed to", loop: "They blame each other", outside: "Someone waits for those two",
  stuck: "The electrician opted out", outOfCalls: "Three calls and no date", done: "Done",
};

export function ScreensGallery() {
  const [plays, setPlays] = useState(0);
  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8">
      <h1 className="headline text-3xl">Every state of the board</h1>
      <p className="mt-1 text-soft">Sample data, for the team. The buttons do nothing here.</p>
      <section className="mt-8 max-w-xl">
        <button className="button mb-6" onClick={() => setPlays(plays + 1)}>Play the “Asli kal: aap” moment</button>
        {plays > 0 && <Board key={plays} state={KITCHEN.you} onAct={() => {}} fresh={["switches"]} />}
      </section>
      <div className="mt-8 grid gap-x-14 gap-y-14 lg:grid-cols-2">
        {Object.entries({ ...KITCHEN, ...OTHERS }).map(([key, state]) => (
          <section key={key}>
            <h2 className="mb-5 border-b border-foreground/25 pb-1 text-soft">
              {NAMES[key as keyof typeof NAMES]} <span className="text-sm">({longDate(state.today)})</span>
            </h2>
            <Board state={state} onAct={() => {}} />
          </section>
        ))}
      </div>
      <h2 className="headline mt-16 text-3xl">Every way a call can end</h2>
      <p className="mt-1 text-soft">Sample results. The buttons do nothing useful here.</p>
      <div className="mt-8 grid gap-x-14 gap-y-14 lg:grid-cols-2">
        {Object.entries(RESULTS).map(([name, result]) => (
          <section key={name} className="max-w-md">
            <h3 className="mb-5 border-b border-foreground/25 pb-1 text-soft">{name}</h3>
            <p className="headline mb-4 text-3xl leading-none">{whatChanged(result, CALLED_TASK).title}</p>
            <CallOutcome task={CALLED_TASK} result={result} onState={() => {}} onResult={() => {}} onClose={() => {}} />
          </section>
        ))}
      </div>
    </main>
  );
}
