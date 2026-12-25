// Card C0. Asks two things, with real requests that cost a tiny amount of credit:
//   1. Can Prism tell the six kinds of reply apart?
//   2. Does sarvam-105b return valid JSON for a DayMention?
// Run: node --conditions=react-server --env-file=.env.local evals/prism.ts
import { askPrism } from "../src/understand/prism.ts";
import { Day } from "../src/understand/day.ts";
import { askJson } from "../src/understand/sarvam.ts";
import { replies } from "./data.ts";

const ASK = `Find the day the speaker mentions, in a Hinglish reply about some work.
Set at most one of these: word (aaj, kal, parso or a weekday), inDays ("do din mein" is 2), dayOfMonth ("28 tarikh" is 28).
If they mention no day, all three are null and tense is unclear. "kal" and "parso" can be past or future, so read the verb.`;

const blocked = replies.filter((r) => r.stuck_with !== null);
let right = 0, stuckRight = 0, valid = 0, dayRight = 0;
for (const r of replies) {
  const got = await askPrism({ task: r.task, lastPromise: null, contactWords: r.words });
  if (got.reply === r.reply) right++;
  if (r.stuck_with !== null && got.stuckWith === r.stuck_with) stuckRight++;

  const day = await askJson(Day, ASK, r.words).catch(() => null);
  const sameDay = JSON.stringify(day) === JSON.stringify(r.day);
  if (day) valid++;
  if (sameDay) dayRight++;

  console.log([
    got.reply === r.reply ? "right" : "WRONG", r.id.padEnd(9), `${got.reply} ${got.p.toFixed(2)}`,
    r.stuck_with && `stuck with ${got.stuckWith} ${got.stuckP.toFixed(2)} (we said ${r.stuck_with})`,
    `day ${sameDay ? "right" : JSON.stringify(day)}`,
  ].filter(Boolean).join("  "));
}
const of = `of ${replies.length}`;
console.log(`\nPrism, kind of reply: ${right} ${of} (the gate is 9 of 12)`);
console.log(`Prism, who it's stuck with: ${stuckRight} of ${blocked.length}`);
console.log(`sarvam-105b, valid JSON: ${valid} ${of}, and the right day: ${dayRight} ${of}`);
