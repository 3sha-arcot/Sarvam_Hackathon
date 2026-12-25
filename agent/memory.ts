// Card B3. Does the agent remember? Typed calls through the same script as the voice agent.
// Uses real credits, a very small amount. Leave a minute between runs.
// Run: node --conditions=react-server --env-file=.env.local agent/memory.ts
import type { Turn } from "../src/contracts/types.ts";
import { nextReply, openingLine } from "../src/voice/text-agent.ts";

interface Call { name: string; variables: Record<string, string>; says: string[]; check: (replies: string[]) => string[] }

const call = (task: string, call_type: string, promise_history = "", customer_answer = "") =>
  ({ customer_name: "Riya", today: "2026-12-30", task, call_type, promise_history, customer_answer });
const has = (text: string, words: string) => text.includes(words.replace(/[.।]$/, ""));
const times = (replies: string[], words: string) => replies.filter((r) => has(r, words)).length;
const offers = (replies: string[]) => replies.some((r) => /yaad dila/i.test(r));
const only = (problems: [boolean, string][]) => problems.filter(([bad]) => bad).map(([, why]) => why);

/** The first reply must repeat the promise word for word. After that it's never brought up again. */
const remembers = (promise: string, task: string) => (replies: string[]) => only([
  [!has(replies[0], promise), "didn't repeat the promise"],
  [!has(replies[0], task), "didn't name the work"],
  [times(replies, promise) > 1, "brought the promise up more than once"],
  [offers(replies), "offered a reminder again"],
]);
const followUp = (task: string, promise: string, ...says: string[]): Call =>
  ({ name: `follow-up: ${promise}`, variables: call(task, "follow_up", promise), says, check: remembers(promise, task) });

const ANSWER = "Fridge ke paas, do switch.";
const NEWS = "Wiring ka kaam ho gaya hai";
const calls: Call[] = [
  followUp("Kitchen cabinets", "Cabinet budhvaar tak pakka", "Haan boliye", "Thoda late ho gaya, parso tak ho jayega."),
  followUp("Blouse stitching", "Kal shaam tak de dungi", "Haan ji", "Kapda nahi aaya abhi tak."),
  followUp("AC repair", "28 tareekh ko aata hoon", "Ji boliye", "Bas aaj aa raha hoon."),
  followUp("Sofa", "शनिवार तक पक्का हो जाएगा।", "हाँ बोलिए", "दो दिन और लगेंगे।"),
  followUp("Curtains", "Do din mein ho jayega", "Kaun? Achha haan boliye", "Haan haan, ho jayega."),
  { name: "the customer's answer", variables: call("Wiring", "follow_up", "", ANSWER), says: ["Haan boliye", "Achha, theek hai. Parso tak kar dunga."],
    check: (r) => only([[!has(r[0], ANSWER), "didn't pass on the answer"]]) },
  { name: "news about someone else's work", variables: call("Kitchen cabinets", "follow_up", "Cabinet budhvaar tak pakka", NEWS), says: ["Haan boliye", "Achha, toh shanivaar tak laga dunga."],
    check: (r) => only([[!has(r[0], NEWS), "didn't pass on the news"], [!has(r[0], "Cabinet budhvaar tak pakka"), "didn't repeat the promise"]]) },
  { name: "reminder: first call, a far day", variables: call("Curtains", "first"), says: ["Haan boliye", "Shanivaar tak ho jayega."],
    check: (r) => only([[!offers(r), "didn't offer a reminder"]]) },
  { name: "no reminder: first call, due tomorrow", variables: call("Curtains", "first"), says: ["Haan boliye", "Kal tak ho jayega."],
    check: (r) => only([[offers(r), "offered a reminder for tomorrow"]]) },
];

async function hold({ variables, says }: Call): Promise<string[]> {
  const turns: Turn[] = [{ who: "agent", text: openingLine(variables) }];
  const replies: string[] = [];
  for (const text of says) {
    turns.push({ who: "contact", text });
    const { reply } = await nextReply(variables, turns);
    turns.push({ who: "agent", text: reply });
    replies.push(reply);
  }
  return replies;
}

const results = await Promise.all(calls.map(async (c) => {
  const replies = await hold(c).catch((err: Error) => err);
  return { name: c.name, replies, wrong: replies instanceof Error ? [replies.message] : c.check(replies) };
}));
for (const { name, replies, wrong } of results) {
  console.log(`${wrong.length ? "WRONG" : "right"}  ${name}${wrong.length ? `: ${wrong.join(", ")}` : ""}`);
  if (Array.isArray(replies)) for (const r of replies) console.log(`       ${r}`);
}
const score = (kind: typeof results) => `${kind.filter((r) => r.wrong.length === 0).length} of ${kind.length}`;
console.log(`\nEarlier promise right: ${score(results.filter((r) => r.name.startsWith("follow-up")))}. All: ${score(results)}`);
