import "server-only";
import { z } from "zod";
import type { CandidateKind } from "../contracts/extras.ts";
import type { Reply, StuckWith } from "../contracts/types.ts";
import { DAYS, NUMBERS, SURE, type PickedDay } from "./day.ts";
import { sarvam } from "./sarvam.ts";

// Each option is written as the case where it applies, because Prism scores every option on its own.
// Short labels like "The customer" got the right answer but left it unsure. evals/chains.ts measures this.
export const REPLIES = {
  firm: "They promised a specific day, date or time when it will be ready",
  vague: "They said they will do it, or that it is not done yet, but gave no specific day and blamed nobody else",
  blocked: "They cannot go on until somebody else acts first: another worker, a supplier or delivery, " +
    "or the customer, who is the person the agent calls for",
  done: "They said the work is already finished or delivered",
  refused: "They said they will not do this work",
  opt_out: "They asked not to be called again",
} satisfies Record<Reply, string>;

const STUCK_WITH = {
  contact: "The contact themselves: they were busy, forgot, were ill, or simply have not done their own part",
  another_worker: "A different worker, such as an electrician, plumber, painter or carpenter, who must finish their part first",
  supplier: "A shop, company, factory, dealer or courier that must send a part or material, or goods still on the way",
  customer: "The customer, who is the person the agent calls for: they have not decided, told, approved, measured, chosen, paid, or been at home",
  unclear: "The contact gave no reason and named nobody",
} satisfies Record<StuckWith, string>;

const REMINDER = {
  yes: "The agent offered to remind them, and the contact agreed",
  no: "The agent offered to remind them, and the contact said no",
  not_asked: "The agent never offered a reminder, or the contact did not answer",
};

const QUESTIONS = {
  reply_type: {
    type: "choice", instructions: "What kind of answer did the contact finally give?", criteria: REPLIES,
  },
  stuck_with: {
    type: "choice",
    instructions: "The contact is a worker or shop doing a job for a customer, and the job is late. " +
      "According to the contact, who is the job waiting for right now?",
    criteria: STUCK_WITH,
  },
  reminder: {
    type: "choice", instructions: "Did the contact agree to get a reminder call?", criteria: REMINDER,
  },
};

const DAY_IN_CALL = {
  day: {
    type: "choice", criteria: DAYS,
    instructions: "Which day did the contact finally promise the work for? Use the contact's own word for it, not the agent's. " +
      "If they only said yes to a day the agent asked about, use that day. Do not use an old promise that the agent repeats.",
  },
  number: {
    type: "choice", criteria: NUMBERS,
    instructions: "In how many days, or on which date of the month, did the contact finally promise the work?",
  },
};
const DAY_IN_MESSAGE = {
  day: {
    type: "choice", criteria: DAYS, instructions: "Which day was the work finally promised for? Use the word in the message.",
  },
  number: {
    type: "choice", criteria: NUMBERS, instructions: "In how many days, or on which date of the month, was the work finally promised?",
  },
};

// Without these, sarvam-105b fills an empty title with one of the examples from its instructions.
// evals/drafts.ts measures the wording.
const NAMES_WORK = {
  named: "It has a noun for the thing or the job, in Hindi or English, in Roman or Devanagari letters: clothes, furniture, " +
    "a machine, a fitting, a part of the house, or a job like wiring or paint",
  missing: "It has no such noun. It only has words for people, days, promises and excuses",
};
const NAMES_PERSON = {
  named: "The message gives the name or the job of the person who promised the work, such as Suresh, tailor or plumber",
  missing: "The message never says who promised the work. It may greet the customer, with a word like madam, sir, didi or bhaiya",
};
/** When only the work was named. Anything else stays empty, because a wrong guess is worse than a question. */
export const USUAL_JOB = {
  Tailor: "Clothes: stitching or altering a blouse, suit, kurta, lehenga or uniform",
  Carpenter: "Things made of wood: cabinets, cupboards, almari, beds, tables, wooden doors",
  Electrician: "Wiring, switches, lights, fans or a geyser",
  Plumber: "Taps, pipes, a leak, a sink, a toilet or a water tank",
  Painter: "Painting or polishing walls, gates or rooms",
  "AC mechanic": "Repairing or servicing an AC, a fridge or a washing machine",
  other: "Any other work, such as tiles, metal grills, glass, food, shoes, phones or laptops, or the message does not say what the work is",
};
const ABOUT_MESSAGE = {
  work: { type: "choice", criteria: NAMES_WORK, instructions: "A worker or shop promised this about some work. " +
    "Does the message say which thing or job it is about?" },
  person: { type: "choice", criteria: NAMES_PERSON, instructions: "Does the message say who promised the work?" },
  job: { type: "choice", criteria: USUAL_JOB, instructions: "What kind of work is the message about?" },
};

const picked = <K extends string>(options: Record<K, string>) => {
  const ids = Object.keys(options) as [K, ...K[]];
  // We read `probabilities`, not `confidence`: that one is rescaled, so our 0.75 limit would mean something else.
  return z.object({ choice: z.enum(ids), probabilities: z.record(z.enum(ids), z.number()) })
    .transform(({ choice, probabilities }) => ({ choice, p: probabilities[choice] ?? 0, all: probabilities }));
};
const DayAnswers = z.object({ day: picked(DAYS), number: picked(NUMBERS) });
const Answers = DayAnswers.extend({ reply_type: picked(REPLIES), stuck_with: picked(STUCK_WITH), reminder: picked(REMINDER) });
const pickedDay = ({ day, number }: z.infer<typeof DayAnswers>): PickedDay =>
  ({ day: day.choice, p: day.p, number: number.choice, numberP: number.p, days: day.all, numbers: number.all });

async function ask<T>(form: z.ZodType<T>, state: object, questions: object): Promise<T> {
  return z.object({ answers: form }).parse(await sarvam("/v2/systemone", { model: "sarvam-prism", state, questions })).answers;
}

export interface Judged {
  reply: Reply; p: number; stuckWith: StuckWith; stuckP: number; day: PickedDay; nudgeOk: boolean | null;
  quote: string;
}

/** Every decision about a call comes from Prism: the kind of reply, who it's stuck with, the day, the reminder and the line to quote. */
export async function askPrism(input: {
  task: string; lastPromise: string | null;
  conversation: string; // both sides, because "haan" means nothing without the question
  lines: string[]; // only what the contact said, to quote from
}): Promise<Judged> {
  // Choosing a whole line means the quote is always word for word. A choice needs two options, so add one.
  const quotes = Object.fromEntries([...input.lines, "None of these"].map((line, i) => [`line${i}`, line]));
  const answers = await ask(
    Answers.extend({ quote: picked(quotes) }),
    { task: input.task, last_promise: input.lastPromise ?? "none", conversation: input.conversation },
    {
      ...QUESTIONS, ...DAY_IN_CALL,
      quote: {
        type: "choice", criteria: quotes,
        instructions: "Which line is the contact's main answer about the work: when it will be ready, what it is waiting for, " +
          "that it is done, or that they refuse? Not a greeting, and not their answer about a reminder.",
      },
    },
  );
  const { reply_type: r, stuck_with: s, reminder } = answers;
  const nudgeOk = reminder.p < SURE || reminder.choice === "not_asked" ? null : reminder.choice === "yes";
  return {
    reply: r.choice, p: r.p, stuckWith: s.choice, stuckP: s.p, day: pickedDay(answers), nudgeOk,
    quote: input.lines[Number(answers.quote.choice.slice(4))] ?? input.lines.at(-1) ?? "",
  };
}

export interface MessageFacts {
  day: PickedDay;
  work: boolean;   // did they say what the work is?
  person: boolean; // did they say who promised it?
  job: string | null; // who usually does that work
}

/** For a promise that somebody pasted, typed or said. */
export async function askPrismMessage(message: string): Promise<MessageFacts> {
  const answers = await ask(
    DayAnswers.extend({ work: picked(NAMES_WORK), person: picked(NAMES_PERSON), job: picked(USUAL_JOB) }),
    { message }, { ...DAY_IN_MESSAGE, ...ABOUT_MESSAGE });
  const { job } = answers;
  // Lower than SURE, because you check the form before anything is saved. Real ones scored 0.66 or more.
  const named = ({ choice, p }: { choice: "named" | "missing"; p: number }) => choice === "named" && p >= 0.6;
  return {
    day: pickedDay(answers), work: named(answers.work), person: named(answers.person),
    job: job.choice !== "other" && job.p >= SURE ? job.choice : null,
  };
}

const LINE_KINDS = {
  firm: "A worker or shop promises to finish or deliver the work on a day, without any condition",
  estimate: "A worker or shop gives an expected or rough day, or a day that depends on something else happening first",
  request: "The customer asks for the work, asks when it will be ready, or tells somebody to do it",
  completed: "It says the work is already finished, delivered or paid for",
  unclear: "It mentions some work, but nobody promises, expects, asks for or finishes anything",
} satisfies Record<CandidateKind, string>;

/** For one line of a document, a chat or a meeting. `around` is the text next to it, so "haan, kal" makes sense. */
export async function askPrismLine(line: string, around: string): Promise<{ kind: CandidateKind; p: number; day: PickedDay }> {
  const [{ kind }, day] = await Promise.all([
    ask(z.object({ kind: picked(LINE_KINDS) }), { line, around }, {
      kind: { type: "choice", criteria: LINE_KINDS, instructions: "What does the line say about the work? Judge only the line. The rest is only there to explain it." },
    }),
    // The day is judged from the line alone. With its neighbours in view, a heading took the day of the line below it.
    ask(DayAnswers, { line }, {
      day: { type: "choice", criteria: DAYS, instructions: "Which day does the line give for the work? Use the word in the line." },
      number: { type: "choice", criteria: NUMBERS, instructions: "In how many days, or on which date of the month, does the line say?" },
    }),
  ]);
  return { kind: kind.p >= SURE ? kind.choice : "unclear", p: kind.p, day: pickedDay(day) };
}

const COMPARE = {
  same: "Both say the same thing about the same work",
  moved: "Both are about the same work, and the new one gives a later or different day",
  conflict: "Both are about the same work, and they can't both be true",
  different: "They are about different work",
};
/** Does a new statement fit with an earlier one? We only point it out. It never changes a task or judges a person. */
export async function askPrismCompare(before: string, now: string): Promise<keyof typeof COMPARE | null> {
  const { relation } = await ask(z.object({ relation: picked(COMPARE) }), { before, now }, {
    relation: { type: "choice", criteria: COMPARE, instructions: "How does the new statement compare with the earlier one?" },
  });
  return relation.p >= SURE ? relation.choice : null;
}

/**
 * Which of these tasks is the same job as a new one? Gives its place in the list, or null.
 * Closeness of meaning can't tell: "Bike repair" is as close to "Car repair" as to "Motorcycle repair".
 */
export async function askPrismSame(name: string, others: string[]): Promise<number | null> {
  if (others.length === 0) return null;
  const jobs = Object.fromEntries(others.map((o, i) => [`job${i}`, `It is the same job as: ${o}`]));
  const criteria = { ...jobs, none: "It is a different job from all of these: another thing, another place, or other work on the same thing" };
  const { same } = await ask(z.object({ same: picked(criteria as Record<string, string>) }), { new_job: name }, {
    same: { type: "choice", criteria, instructions: "Is the new job the very same piece of work as one of these, only named differently or in another language?" },
  });
  return same.p >= SURE && same.choice !== "none" ? Number(same.choice.slice(3)) : null;
}
