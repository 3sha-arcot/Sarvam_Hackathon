// R15, "Ek ek karke". Does a long question split into its real parts, and does a single question stay whole?
// Uses real credits, a very small amount. Leave a minute between runs. Written by Claude, not taken from real messages.
// Run: node --conditions=react-server --env-file=.env.local evals/parts.ts
import { questionParts } from "../src/understand/parts.ts";

process.env.SARVAM_FAKE = "0"; // a score from the stand-ins would mean nothing

/** The question, and how many parts it really has. 1 means it must stay whole. */
const CASES: [question: string, parts: number][] = [
  ["Switch kahan, kitne, aur kaunsa colour?", 3],
  ["Blouse ka gala kaisa rakhein aur sleeves kitni lambi?", 2],
  ["Cake kis flavour ka, kitne kilo ka, aur naam kya likhna hai?", 3],
  ["Tiles kaunsi lagani hain? Aur kab se kaam shuru karein?", 2],
  ["पर्दे किस रंग के और कितने लंबे चाहिए?", 2],
  ["Which wall should the shelf go on, and how high?", 2],
  ["Sofa ka kapda kaunsa, aur purana kapda phenk dun kya?", 2],
  ["Card pe kiska naam pehle aayega, tareekh kya hai, aur kitne card chahiye?", 3],
  ["Pankha kahan lagega aur uska switch kidhar chahiye?", 2],
  ["Gate ka design kaunsa, paint kaunsa?", 2],
  ["Fridge aur washing machine kahan rakhni hai?", 1],
  ["Kitchen aur bathroom dono mein same tiles lagani hain kya?", 1],
  ["Ramesh aur main kal aa jayein kya?", 1],
  ["Bhaiya, switch kahan lagane hain?", 1],
  ["लाल और सफ़ेद में से कौन सा रंग चाहिए?", 1],
];
const lines: string[] = [];
let split = 0, whole = 0;
for (let i = 0; i < CASES.length; i += 4) {
  await Promise.all(CASES.slice(i, i + 4).map(async ([question, n], j) => {
    const got = await questionParts(question).then((g) => g.parts, (err: Error) => err.message);
    const right = Array.isArray(got) && (got.length || 1) === n;
    if (right) { if (n > 1) split++; else whole++; }
    lines[i + j] = `${right ? "ok   " : "WRONG"} ${n} ${question} -> ${Array.isArray(got) ? got.join(" | ") || "whole" : `failed: ${got}`}`;
  }));
}
console.log(lines.join("\n"));
console.log(`\nSplit into the right number: ${split} of ${CASES.filter(([, n]) => n > 1).length}. Single questions left whole: ${whole} of ${CASES.filter(([, n]) => n === 1).length}.`);
