// R2, "Do raaste". Does it suggest two answers when you have a choice, and stay quiet when only you can know?
// Uses real credits, a very small amount. Leave a minute between runs.
// Run: node --conditions=react-server --env-file=.env.local evals/options.ts
// Add `report` to score the held-back ones. Never change the prompt because of something you saw in those.
import { suggestOptions } from "../src/understand/options.ts";

process.env.SARVAM_FAKE = "0"; // a score from the stand-ins would mean nothing

// true: a choice, so two answers. false: a fact only you know, so none. Written by Claude, not taken from real messages.
type Case = [question: string, title: string, choice: boolean];
const TUNE: Case[] = [
  ["Switch kahan lagane hain?", "Switch positions", true],
  ["Deewar pe kaunsa colour karna hai?", "Living room paint", true],
  ["Blouse ki sleeves kaisi chahiye?", "Blouse", true],
  ["Cabinet ka handle kaisa lagaun?", "Kitchen cabinets", true],
  ["पर्दे किस कपड़े के बनाने हैं?", "Parde", true],
  ["Tiles matt chahiye ya glossy?", "Bathroom tiles", true],
  ["Where should the shelf go?", "Wall shelf", true],
  ["Purana sofa ka kapda phenk dun kya?", "Sofa cover", true],
  ["Logo upar rakhna hai ya beech mein?", "Wedding card", true],
  ["Darwaza andar khulega ya bahar?", "Bathroom door", true],
  ["Khidki kitni chaudi hai?", "Window frame", false],
  ["Aapka poora address kya hai?", "Fridge delivery", false],
  ["Kitne log aa rahe hain?", "Birthday catering", false],
  ["Budget kitna hai?", "Kitchen renovation", false],
  ["Aap ghar pe kab milenge?", "AC service", false],
  ["Advance bhej diya kya?", "Tent booking", false],
  ["आपका मोबाइल नंबर क्या है?", "Gas connection", false],
  ["What is the model number of the washing machine?", "Washing machine repair", false],
  ["Kamar ka naap kya hai?", "Pant stitching", false],
  ["Society se permission mil gayi?", "Balcony grill", false],
];
const REPORT: Case[] = [
  ["Mirror kahan tangna hai?", "Hall mirror", true],
  ["Card pe font kaisa rakhein?", "Visiting card", true],
  ["Lehenge ka border patla ya chauda?", "Lehenga", true],
  ["Which side should the bed face?", "Bedroom furniture", true],
  ["नल पीतल का लगाऊँ या स्टील का?", "Kitchen tap", true],
  ["Bill kis naam pe banana hai?", "Furniture bill", false],
  ["Kamre ki height kitni hai?", "Wardrobe", false],
  ["Saamaan pahunch gaya kya?", "Tiles delivery", false],
  ["Shaadi kis tareekh ko hai?", "Wedding card", false],
  ["How many chairs do you need?", "Function hall", false],
];

const cases = process.argv.includes("report") ? REPORT : TUNE;
const results: { right: boolean; line: string }[] = [];
for (let i = 0; i < cases.length; i += 4) { // a few at a time, so it's quick without a rush
  results.push(...await Promise.all(cases.slice(i, i + 4).map(async ([question, title, choice]) => {
    const got = await suggestOptions(question, title).then((g) => g.options, (err: Error) => err.message);
    const right = Array.isArray(got) && (got.length === 2) === choice;
    return { right, line: `${right ? "ok   " : "WRONG"} ${choice ? "choice" : "fact  "} ${question} -> ${Array.isArray(got) ? got.join(" | ") || "nothing" : `failed: ${got}`}` };
  })));
}
for (const r of results) console.log(r.line);
const score = (want: boolean) => `${results.filter((r, i) => cases[i][2] === want && r.right).length} of ${cases.filter((c) => c[2] === want).length}`;
console.log(`\nTwo answers for a choice: ${score(true)}. Quiet about a fact: ${score(false)}.`);
