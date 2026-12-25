import "server-only";
import { z } from "zod";
import type { Reply, StuckWith } from "../contracts/types.ts";
import { sarvam } from "./sarvam.ts";

const REPLIES = {
  firm: "Gives a specific day or time when it will be ready",
  vague: "Says it will happen but gives no specific day or time",
  blocked: "Says the work cannot move until something else happens",
  done: "Says the work is already finished",
  refused: "Says they will not do the work",
  opt_out: "Asks not to be called again",
} satisfies Record<Reply, string>;

const STUCK_WITH = {
  contact: "The person speaking",
  another_worker: "Another worker or tradesperson",
  supplier: "A supplier, delivery or missing material",
  customer: "The customer, who must decide, pay, share or provide something",
  unclear: "They did not say",
} satisfies Record<StuckWith, string>;

const QUESTIONS = {
  reply_type: {
    type: "choice", instructions: "What kind of answer did the contact finally give?", criteria: REPLIES,
  },
  stuck_with: {
    type: "choice", instructions: "Who must act next for this work to move?", criteria: STUCK_WITH,
  },
};

const pick = <K extends string>(options: Record<K, string>) => {
  const ids = Object.keys(options) as [K, ...K[]];
  return z.object({ choice: z.enum(ids), probabilities: z.record(z.enum(ids), z.number()) });
};
const Answer = z.object({ answers: z.object({ reply_type: pick(REPLIES), stuck_with: pick(STUCK_WITH) }) });

export interface Judged { reply: Reply; p: number; stuckWith: StuckWith; stuckP: number }

/**
 * Prism picks the kind of reply and who the work is stuck with.
 * We read `probabilities`, not `confidence`: that one is rescaled, so our 0.75 limit would mean something else.
 */
export async function askPrism(input: {
  task: string; lastPromise: string | null; contactWords: string;
  conversation?: string; // both sides, because "haan" means nothing without the question
}): Promise<Judged> {
  const { answers } = Answer.parse(await sarvam("/v2/systemone", {
    model: "sarvam-prism",
    state: {
      task: input.task, last_promise: input.lastPromise ?? "none", contact_words: input.contactWords,
      ...(input.conversation && { conversation: input.conversation }),
    },
    questions: QUESTIONS,
  }));
  const { reply_type: r, stuck_with: s } = answers;
  return {
    reply: r.choice, p: r.probabilities[r.choice] ?? 0,
    stuckWith: s.choice, stuckP: s.probabilities[s.choice] ?? 0,
  };
}
