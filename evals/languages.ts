// What really works in each language? It speaks a sentence, listens to it, reads it, and translates it.
// Run: node --conditions=react-server --env-file=.env.local evals/languages.ts [kn-IN ...]
// Uses real credits: about 12 requests for each language. "yes" means our check passed. It doesn't mean
// that a person who speaks the language has read it, so the words are printed for someone to check.
import type { Lang } from "../src/contracts/extras.ts";
import { asksToStop, CALL_WORDS } from "../src/core/call-words.ts";
import { resolveDate } from "../src/core/dates.ts";
import { isLang, LANGS, LANGUAGES } from "../src/core/languages.ts";
import { agreedDay, dayWords } from "../src/core/written-days.ts";
import { dictate } from "../src/understand/dictate.ts";
import { transcribe } from "../src/understand/transcribe.ts";
import { detect, translate } from "../src/understand/translate.ts";
import { understand } from "../src/understand/understand.ts";
import { speak } from "../src/voice/tts.ts";
import { record } from "./record.ts";

process.env.SARVAM_FAKE = "0";
const TODAY = "2026-12-28", WEDNESDAY = "2026-12-30";
const HINDI = { when: "Bookshelf kab tak ho jayega?", day: "बुधवार तक पक्का कर दूंगा।", stop: "कृपया मुझे दोबारा फ़ोन मत करना।" };
const asked = process.argv.slice(2);
const langs = asked.length ? asked.filter(isLang) : LANGS;
const COLUMNS = ["speaks", "hears the day", "reads a date", "obeys a stop", "translates", "knows it", "dictates"];

async function check(lang: Lang) {
  const words = lang === "hi-IN" ? HINDI : CALL_WORDS[lang];
  const show: string[] = [];
  const call = (text: string) => understand({ task: "Bookshelf", lastPromise: null, today: TODAY, language: lang,
    turns: [{ who: "agent", text: words.when.replace("{task}", "Bookshelf") }, { who: "contact", text }] });
  const tried = (what: string, run: () => Promise<boolean>) => run().catch((err: Error) => { show.push(`${what} failed: ${err.message}`); return false; });
  const voice = speak(words.day, lang);
  voice.catch(() => {}); // each check below reports it
  const file = async () => { const v = await voice; return new File([v.bytes], "voice.mp3", { type: v.mime }); };

  const passed = await Promise.all([
    tried("Speaking", async () => (await voice).bytes.length > 0),
    tried("Hearing", async () => {
      const { text } = await transcribe(await file(), { language: lang, ownLetters: true });
      show.push(`heard: ${text}`);
      return dayWords(text).some((d) => d.word === "budhvaar");
    }),
    tried("Reading", async () => {
      const u = await call(words.day);
      show.push(`read as: ${u.reply} ${u.p.toFixed(2)}, ${u.day.word}`);
      return u.reply === "firm" && resolveDate(agreedDay(u.day, words.day), TODAY) === WEDNESDAY;
    }),
    tried("Stopping", async () => (await call(words.stop)).reply === "opt_out" && asksToStop(words.stop)),
    tried("Translating", async () => {
      const there = await translate("The first switch goes next to the fridge. Don't put 2 near the sink.", "en-IN", lang);
      const back = await translate(words.day, lang, lang === "en-IN" ? "hi-IN" : "en-IN");
      show.push(`translated: ${there.text}`, `and back: ${back.text}`);
      return lang === "en-IN" ? back.warnings.length === 0 : there.warnings.length === 0 && LANGUAGES[lang].script.test(there.text) && /wednesday/i.test(back.text);
    }),
    tried("Knowing", async () => (await detect(words.day)) === lang),
    tried("Dictating", async () => {
      const got = await dictate(await file(), { question: words.when.replace("{task}", "Bookshelf"), words: ["Bookshelf"], language: lang });
      show.push(`dictated: ${got.text}`);
      return dayWords(got.text).some((d) => d.word === "budhvaar");
    }),
  ]);
  return { lang, passed, show };
}

const results = [];
for (const lang of langs) results.push(await check(lang)); // one language at a time, to stay under the limit
console.log(`\n| ${new Date().toISOString().slice(0, 10)} | ${COLUMNS.join(" | ")} |\n|${"---|".repeat(COLUMNS.length + 1)}`);
for (const { lang, passed } of results) console.log(`| ${LANGUAGES[lang].name} | ${passed.map((p) => (p ? "yes" : "NO")).join(" | ")} |`);
for (const { lang, show } of results) console.log(`\n${LANGUAGES[lang].name}\n  ${show.join("\n  ")}`);
if (results.some((r) => r.passed.includes(false))) process.exitCode = 1;
record(asked.length ? `languages-${langs.join("-")}` : "languages", ["bulbul", "saaras", "sarvam-prism", "sarvam-105b", "mayura", "dictate-v1"], { columns: COLUMNS, results });
