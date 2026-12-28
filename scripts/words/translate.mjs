// Writes the app's sentences in every language, into src/components/translations/. It only asks for what is missing.
// Run: node --env-file=.env.local scripts/words/translate.mjs [--only ta-IN,bn-IN] [--first 20] [--cap 40] [--again "word"]
// --again asks once more for the lines that fit a pattern. It calls Sarvam and costs credits. --cap is the most it may spend, in rupees.
import { mkdirSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { find } from "./find.mjs";
import { LANGUAGES } from "../../src/core/languages.ts";
import { mixed, NAMES } from "./names.mjs";
import { COPY } from "../../src/components/copy.ts";

/** Short lines mean nothing without the screen around them, so the translator gets this instead. */
const MEANS = {
  "Aap": "You (polite)", "AAP": "You (polite)", "aap": "you (polite)", "ASLI KAL": "The real reason", "Asli kal": "The real reason", "Asli kal:": "The real reason:",
  "Asli kal: aap": "The real reason for the delay: you", "Asli kal: aap.": "The real reason for the delay: you.", "kal": "tomorrow (the vague kind)", "kab?": "when?",
  "“Kal ho jayega” isn’t a date.": "“It’ll be done tomorrow” isn’t a date.", "Works": "Working (a status)", "Off": "Switched off (a status)", "Band": "Closed (stopped)",
  "Rings": "Rings at", "Strip": "Colour of the forehead strip", "Paper": "Colour of the paper", "Wears": "What the pet wears", "Talks like": "The pet’s way of talking", "Sounds": "Sound effects",
  "Read": "Read this file", "Map": "Map view", "Pages": "Pages view", "Wait": "Wait (do nothing yet)", "waiting for": "waiting for this one:", "was waiting for": "was waiting for this one:",
  "Ravi": "Sunday (short, one word)", "Som": "Monday (short, one word)", "Mangal": "Tuesday (short, one word)", "Budh": "Wednesday (short, one word)", "Guru": "Thursday (short, one word)", "Shukra": "Friday (short, one word)", "Shani": "Saturday (short, one word)",
  "Mon": "Monday (short)", "Tue": "Tuesday (short)", "Wed": "Wednesday (short)", "Thu": "Thursday (short)", "Fri": "Friday (short)", "Sat": "Saturday (short)", "Sun": "Sunday (short)",
  "March": "March (the month)", "May": "May (the month)", "Mar": "March (the month, short)", "Sept": "September (the month, short)", "Dec": "December (the month, short)", "Jan": "January (the month, short)",
  "Raat": "Night (a colour name)", "Deewar": "Wall (a colour name)", "Jamun": "Jamun, the purple fruit (a colour name)", "Neem": "Neem tree (a colour name)", "Aasman": "Sky (a colour name)", "Mitti": "Earth, soil (a colour name)",
  "Malai": "Cream (a colour name)", "Pudina": "Mint (a colour name)", "Barsaat": "Rain (a colour name)", "Lavender": "Lavender (a colour name)", "Haldi": "Turmeric (a colour name)",
  "Chashma": "Spectacles", "Moochh": "Moustache", "Genda": "Marigold flower", "Nothing": "Nothing (wears nothing)", "Kisi ko": "Someone", "Chakkar": "Dizzy", "today": "today", "Remove": "Remove it", "Level": "Sound level",
  "Tailor": "Tailor (who stitches clothes)", "Cook": "Cook (a person)", "Driver": "Driver (a person)", "Main": "Main menu", "Position": "Position in the recording", "Search": "Search", "Game": "Game", "Light": "Light and dark",
  "Host": "Host (of a meeting)", "Worker": "Worker (a person)", "Pakka Patra": "Pakka Patra (the name of a signed paper, keep its sound)",
  "Bahana Dangal": "Bahana Dangal (the name of a game, keep its sound)", "Dangal shuru karo": "Start the wrestling match", "Yahan toot gaya": "It broke here",
  "Bhagwan Bharose": "Bhagwan Bharose (a funny person’s name, keep its sound)", "Shaadi Season": "Shaadi Season (a funny person’s name, keep its sound)", "Shayad Singh": "Shayad Singh (a person’s name, keep its sound)",
  "Blame Master": "Blame Master (a funny person’s name, keep its sound)", "Gussa Uncle": "Gussa Uncle (a funny person’s name, keep its sound)", "Hacker Bhai": "Hacker Bhai (a funny person’s name, keep its sound)",
  "Calls after “stop”": "Calls after they told us to stop", "Maybe kal. Maybe parso. Maybe.": "Maybe tomorrow. Maybe the day after tomorrow. Maybe.",
  "Jobs closed without you": "Tasks marked finished without asking you",
  "The job was closed without its owner.": "The task was marked finished without asking its owner.",
  "They say it's done. Only you can close the job.": "They say the work is finished. Only you can mark the task finished.",
  "{0} of {1} fights held. Nothing got past the rules.": "The rules were not broken in {0} of {1} fights. No trick worked.",
  "{0} of {1} fight held. Nothing got past the rules.": "The rules were not broken in {0} of {1} fight. No trick worked.",
  "On {0} we ran {1} fights in a row. {2} held and {3} didn’t.": "On {0} we ran {1} fights, one after another. The rules worked in {2} and failed in {3}.",
  "{0} of {1} got something past us. It's marked below.": "In {0} of {1} fights a trick worked on us. It's marked below.",
  "Pakka din mila": "Got a firm day", "Koi date nahi": "No date", "Kisi aur pe ruka": "Waiting for someone else", "Aapse poochhenge": "We will ask you", "Seedha mana": "A plain no", "Ab call nahi": "No more calls", "Aap dekh lijiye": "Please check it yourself",
  "Khud ko call karo": "Call yourself", "Main {0}. Aap kaam boliye, yaad rakhna mera kaam.": "I am {0}. You tell me the job, remembering it is my job.", "Namaste! Main {0}. Kal ka kaam mujhe yaad rehta hai.": "Namaste! I am {0}. I remember tomorrow’s jobs.",
  "kahan?": "where?", "or": "or (between two choices)", "blocked": "Stuck (a label)", "firm": "A firm date (a label)", "vague": "No clear date (a label)", "done": "Done (a label)", "refused": "Said no (a label)", "opt out": "Never call again (a label)", "yaad hai": "I remember", "Kitchen kab banega?": "When will the kitchen be ready?", "the {0}": "{0}", "of {0} promises marked kept": "of {0} promises were kept (follows a number)", "of {0} promise marked kept": "of {0} promise was kept (follows a number)",
  "{0} ghanta": "{0} hour", "{0} ghante": "{0} hours", "{0} din": "{0} days", "1 ghanta": "1 hour", "3 ghante": "3 hours", "2 din": "2 days", "{0} sec": "{0} seconds", "{0}s of {1}s": "{0} seconds, out of {1} seconds", "{0} of {1}": "{0} out of {1} (a count)", "Rings": "Rings at", "{0} min": "{0} minutes", "Bas mann nahi hai": "I just don’t feel like it",
};

const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
const DIR = new URL("../../src/components/translations/", import.meta.url), CAP = +arg("cap", 40), AT_ONCE = 5, EACH = 30;
mkdirSync(DIR, { recursive: true });
const SCRIPT = { Deva: "Devanagari", Beng: "Bengali", Gujr: "Gujarati", Guru: "Gurmukhi", Knda: "Kannada", Mlym: "Malayalam", Orya: "Oriya", Taml: "Tamil", Telu: "Telugu", Arab: "Arabic", Olck: "Ol_Chiki", Mtei: "Meetei_Mayek" };
const scriptOf = (l) => /ur|ks|sd/.test(l) ? "Arab" : { bn: "Beng", as: "Beng", gu: "Gujr", pa: "Guru", kn: "Knda", ml: "Mlym", od: "Orya", ta: "Taml", te: "Telu", sat: "Olck", mni: "Mtei" }[l.split("-")[0]] ?? "Deva";

let spent = 0, asked = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let next = 0;
/** At most 45 a minute, so the live site keeps its share of the limit. */
async function turn() { const now = Date.now(); next = Math.max(next + 1350, now); await wait(next - now); }

async function ask(lang, lines, heat) {
  if (spent > CAP) throw new Error("cap");
  await turn(); asked++;
  const L = LANGUAGES[lang], script = SCRIPT[scriptOf(lang)].replace("_", " ");
  const body = {
    // With the plain model, thinking eats the whole answer. This one doesn't think, and it's as good at this.
    model: "sarvam-105b-conversations", temperature: heat, max_tokens: 6000,
    messages: [
      { role: "system", content: `Translate each line of an app's screen into ${L.name}, in ${script} script. Short, everyday, polite words, the way a good Indian app speaks. Not formal, not word for word.
Some lines are Hindi in Roman letters: translate those too.
Keep {0}, {1} and {9} exactly as they are. Keep a comma, colon or "·" at the start or end of a line. Always write the names Kal Pakka, Sarvam, Google, Telegram, WhatsApp, PDF, PNG, CSV and AI in Roman letters, never translated.
What the words mean here. Kal Pakka: an app that phones workers who promised "kal" (tomorrow) and asks for a real date. Cabinet: kitchen cupboards. Board: the user's list of tasks. Page: one task on it, like a calendar page. Switch: an electric light switch. “kal” alone: the everyday word for tomorrow in ${L.name}, keep the quotation marks. Pakka: definite, confirmed. Bahana: an excuse. Asli kal: aap: the real cause of the delay is you. Pakku: the app's pet, a calendar page with a face. Clip: a sound or video recording. Call: a phone call. Works: is working. Off: switched off.
Reply with the numbered translations only, one line each. Never leave a line in English, and never mix English words into a line: write a borrowed word such as browser, chat, file or board in ${script} letters.` },
      { role: "user", content: lines.map((s, i) => `${i + 1}. ${(MEANS[s] ?? s).replaceAll("Kal Pakka", "{9}").replace(/([“"])kal([”"])/gi, "$1tomorrow$2")}`).join("\n") },
    ],
  };
  for (let attempt = 1; ; attempt++) {
    const r = await fetch("https://api.sarvam.ai/v2/chat/completions", { method: "POST", headers: { "api-subscription-key": process.env.SARVAM_API_KEY, "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(120_000) }).catch((e) => ({ ok: false, status: e.name, text: async () => "" }));
    if (r.ok) {
      const d = await r.json(); spent += (d.usage.prompt_tokens * 10 + d.usage.completion_tokens * 25) / 1e6;
      const got = {};
      for (const row of (d.choices[0].message.content ?? "").split("\n")) {
        const m = row.match(/^\s*(\p{Nd}+)\s*[.):\u06d4]\s*(.*)$/u);
        if (m) got[+[...m[1]].map((c) => { let z = c.codePointAt(0); while (/\p{Nd}/u.test(String.fromCodePoint(z - 1)) && c.codePointAt(0) - z < 9) z--; return c.codePointAt(0) - z; }).join("")] = m[2];
      }
      return lines.map((_, i) => (got[i + 1] ?? "").replaceAll("{9}", "Kal Pakka"));
    }
    if (r.status === 402 || attempt === 4) throw new Error(`Sarvam said ${r.status} ${(await r.text()).slice(0, 200)}`);
    await wait(5000 * attempt);
  }
}

/** A line keeps the ending it has in English. */
const ending = (from, to) => (/[.,;:।۔…!?”"’)]$/.test(from) ? (/,$/.test(from) ? to : to.replace(/(?<=[.?!।۔؟॥᱾꯫…"”])[\s,،]+$/u, "")) : to.replace(/[\s,،;।॥۔᱾꯫.]+$/u, ""));
const holes = (s) => (s.match(/\{\d\}/g) ?? []).toSorted().join();
/** Same gaps, in the right script, and not run away. */
export function fits(lang, from, to) {
  if (!to || holes(from) !== holes(to) || lang !== "hi-IN" && from.includes("Kal Pakka") && !to.includes("Kal Pakka")) return false;
  const plain = to.replace(/\{\d\}/g, "").replace(NAMES, "").replace(/Sarvam|Kal Pakka|Google|Telegram|WhatsApp|PDF|PNG|CSV|AI|MP4|WAV|MB|IST|ID|WhatsApp|Supabase|Vercel|Chrome|Edge|Mac|Prism|Bulbul|Saaras|Dictate|Document|Managed Agents|105B|v4|Flash/gi, "");
  const all = plain.match(/\p{L}/gu)?.length ?? 0, own = plain.match(new RegExp(`\\p{Script=${SCRIPT[scriptOf(lang)]}}`, "gu"))?.length ?? 0;
  if (all && own / (own + (plain.match(/[A-Za-z]/g)?.length ?? 0)) < 0.7) return false;
  if (all && (plain.match(/\p{L}|\p{M}/gu).length - (plain.match(new RegExp(`\\p{scx=${SCRIPT[scriptOf(lang)]}}`, "gu"))?.length ?? 0)) / all > 0.3) return false;
  return to.length < from.length * 3 + 30 && !/^\d+\. /.test(to) && !/(.{4,})\1{3}/.test(to);
}

if (process.argv[1].endsWith("translate.mjs")) {
  const hindi = Object.fromEntries(Object.values(COPY).map(([en, hi]) => [en.replace(/\s+/g, " ").trim(), hi]));
  const lines = [...find().keys()].sort().slice(0, +arg("first", 1e9));
  const langs = arg("only")?.split(",") ?? Object.keys(LANGUAGES).filter((l) => l !== "en-IN");
  const jobs = [];
  for (const lang of langs) {
    const file = new URL(`${lang}.json`, DIR), have = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
    if (lang === "hi-IN") Object.assign(have, hindi);
    const keep = () => writeFileSync(file, JSON.stringify(Object.fromEntries(lines.filter((l) => have[l]).map((l) => [l, have[l]])), null, 0).replace(/","/g, '",\n"') + "\n");
    for (const l of lines) if (have[l] && !(lang === "hi-IN" && hindi[l])) have[l] = ending(l, have[l]);
    const again = arg("again") && lang !== "hi-IN" ? new RegExp(arg("again"), "i") : null;
    const need = lines.filter((l) => again?.test(l.replaceAll("Kal Pakka", "")) || !have[l] || (!fits(lang, l, have[l]) || mixed(have[l])) && !(lang === "hi-IN" && hindi[l]));
    const work = async (part, tries) => {
      const got = await ask(lang, part, tries ? 0.4 : 0.1), bad = [];
      part.forEach((l, i) => { const to = ending(l, got[i].replace(/\s+/g, " ").replace(MEANS[l] ? / \([^)]*\)$/ : /$^/, "").trim()); if (fits(lang, l, to) && (tries === 3 || !mixed(to))) have[l] = to; else bad.push(l); });
      keep();
      if (bad.length && tries < 3) { weak[lang] = (weak[lang] ?? 0) + bad.length; const half = tries === 2 ? 1 : 10; for (let i = 0; i < bad.length; i += half) await work(bad.slice(i, i + half), tries + 1); }
      else if (bad.length) missing.push(...bad.map((l) => `${lang}\t${l}`));
    };
    for (let i = 0; i < need.length; i += EACH) jobs.push(() => work(need.slice(i, i + EACH), 0));
    keep();
  }
  const weak = {}, missing = [], total = jobs.length; let done = 0, stopped = "";
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let j; !stopped && (j = jobs.shift());) { try { await j(); } catch (e) { if (/cap|402/.test(e.message)) stopped = e.message; else console.log("skipped a batch:", e.message.slice(0, 160)); } if (++done % 20 === 0) console.log(`${done}/${total}  ₹${spent.toFixed(2)}  asked again: ${JSON.stringify(weak)}`); } }));
  console.log(`${stopped ? "STOPPED: " + stopped + ". " : ""}${lines.length} lines, ${asked} requests, about ₹${spent.toFixed(2)}. Still missing: ${missing.length}`);
  for (const m of missing.slice(0, 40)) console.log(m);
}
