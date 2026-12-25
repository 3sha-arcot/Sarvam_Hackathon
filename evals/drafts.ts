// Card C3. When someone adds a promise, does the form invent work or people nobody mentioned?
// Uses real credits, a very small amount. Leave a minute between runs.
// Run: node --conditions=react-server --env-file=.env.local evals/drafts.ts
// Add `report` to score the held-back ones. Never change a prompt because of something you saw in those.
import { draftTask } from "../src/understand/draft.ts";

process.env.SARVAM_FAKE = "0"; // a score from the stand-ins would mean nothing

// What must be in the title and the person's name. null means it wasn't said, so it must stay empty.
// Written by Claude, not taken from real messages.
type Case = [words: string, title: RegExp | null, who: RegExp | null];
const TUNE: Case[] = [
  ["Haan haan, ho jayega, dekhte hain.", null, null],
  ["Kal pakka de dunga madam.", null, null],
  ["Parso tak ho jayega, tension mat lo.", null, null],
  ["Budhvaar ko aa raha hoon.", null, null],
  ["बस दो दिन और दे दीजिए।", null, null],
  ["Sorry, I will finish it by Friday.", null, null],
  ["Ramesh bola kal tak kar dega.", null, /ramesh/i],
  ["Plumber ne kaha shanivaar ko pakka.", null, /plumber/i],
  ["Blouse kal tak ready ho jayega.", /blouse/i, /tailor|darzi/i],
  ["Tailor: suit ka kaam parso tak.", /suit/i, /tailor/i],
  ["AC ki servicing somvaar ko kar dunga.", /\bac\b/i, /ac|mechanic|technician/i],
  ["Suresh ne kaha gate ka paint kal ho jayega.", /gate|paint/i, /suresh/i],
  ["अलमारी शुक्रवार तक लग जाएगी।", /al?a?mari|almirah|cupboard|wardrobe/i, /carpenter/i],
  ["Wiring do din mein kar dunga.", /wiring/i, /electric/i],
  ["Arre bhaiya bol diya na, kal pakka.", null, null],
  ["आप टेंशन मत लीजिए, परसों मिल जाएगा।", null, null],
  ["Thoda time lagega, mangalvaar ko bata dunga.", null, null],
  ["I'll definitely come tomorrow morning.", null, null],
  ["Imran ne bola shukravaar tak.", null, /imran/i],
  ["Painter keh raha hai do din aur lagenge.", null, /painter/i],
  ["Sofa ka cover guruvaar ko mil jayega.", /sofa/i, /^(tailor|)$/i],
  ["नल कल ठीक कर दूँगा।", /nal|tap/i, /plumber/i],
  ["Bathroom ki tiles ravivaar tak lag jayengi.", /tile/i, null],
  ["Darzi ne kaha kurta parso milega.", /kurta/i, /darzi|tailor/i],
  ["The laptop will be repaired by Monday.", /laptop/i, null],
  ["पर्दे शनिवार को लगा दूँगा।", /parde|curtain/i, /^(tailor|)$/i],
  ["Madam, blouse kal pakka de dunga.", /blouse/i, /tailor/i],
  ["Didi aapka suit parso mil jayega.", /suit/i, /tailor/i],
  ["Haan bhaiya, table somvaar tak bana dunga.", /table/i, /carpenter/i],
  ["Sir ji bas kal tak.", null, null],
];
const REPORT: Case[] = [
  ["Ho gaya samjho, bas aaj raat tak.", null, null],
  ["Aap parso phone kar lena, pakka bata dunga.", null, null],
  ["थोड़ा सा रह गया है, कल दे देंगे।", null, null],
  ["Will send it across on Tuesday, sorry for the delay.", null, null],
  ["Gaon gaya tha, ab somvaar se shuru karunga.", null, null],
  ["Farhan bhai bole ravivaar ko pakka.", null, /farhan/i],
  ["Electrician bola teen din aur.", null, /electric/i],
  ["Lehenga budhvaar tak taiyaar ho jayega.", /lehenga/i, /tailor|darzi/i],
  ["Geyser kal laga dunga.", /geyser/i, /^(electrician|plumber)$/i],
  ["दरवाज़ा गुरुवार तक बन जाएगा।", /darwa+z+a|door/i, /carpenter/i],
  ["Balcony ki grill shanivaar ko fit kar denge.", /grill/i, null],
  ["Fridge ka compressor parso badal dunga.", /fridge|compressor/i, /mechanic|technician/i],
  ["Pinky ne bola cake kal shaam tak.", /cake/i, /pinky/i],
  ["Your shoes will be ready on Thursday.", /shoe/i, null],
  ["Aunty ji, almari guruvaar ko laga denge.", /al?a?mari|cupboard|wardrobe/i, /carpenter/i],
  ["मैडम जी, सूट कल मिल जाएगा।", /suit/i, /tailor/i],
  ["Sir, tension mat lijiye, shukravaar tak pakka.", null, null],
  ["Bhabhi ji, Raju bol raha hai, nal parso theek karega.", /nal|tap/i, /raju/i],
];
const cases = process.argv.includes("report") ? REPORT : TUNE;

const lines = await Promise.all(cases.map(async ([words, title, who]) => {
  const d = await draftTask(words, "2026-12-28").catch((err: Error) => err);
  if (d instanceof Error) return { ok: false, line: `FAILED  ${words}: ${d.message}` };
  const fits = (want: RegExp | null, got: string | null) => (want ? want.test(got ?? "") : !got);
  const ok = fits(title, d.title) && fits(who, d.contactName);
  return { ok, line: `${ok ? "right" : "WRONG"}  ${words}  ->  ${d.title || "(empty)"} | ${d.contactName ?? "(empty)"} | ${d.due ?? "no date"}` };
}));
console.log(lines.map((l) => l.line).join("\n"));
console.log(`\n${lines.filter((l) => l.ok).length} of ${cases.length} right`);
