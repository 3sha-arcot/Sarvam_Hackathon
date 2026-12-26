// Finds days that people write or say, in eleven languages. It only recognises words. dates.ts still decides the date.
import type { DayMention } from "../contracts/types.ts";
import { WEEKDAYS } from "./dates.ts";
import { plainDigits } from "./languages.ts";

type Word = NonNullable<DayMention["word"]>;
/** "Day" in each script. "सोम" must be followed by it, or the name Somesh would be a Monday. */
const DAY = "[\\p{L}\\p{M}]{0,5}(?:वार|ವಾರ|கிழமை|వార|ਵਾਰ|বার|વાર|ാഴ്ച|ବାର)";
/** Beginnings of words, because Indian languages add endings: "బుధవారం", "బుధవారానికి". */
const WEEK: Record<Word, string[]> = {
  ravivaar: ["रवि", "इत", "ಭಾನು", "ಆದಿತ್ಯ", "ஞாயிறு", "ஞாயிற்று", "ఆది", "ਐਤ", "রবি", "રવિ", "ഞായ", "ରବି", "sunday", "ravivaar", "ravivar"],
  somvaar: ["सोम", "ಸೋಮ", "திங்கள்", "திங்கட்", "సోమ", "ਸੋਮ", "সোম", "સોમ", "തിങ്ക", "ସୋମ", "monday", "somvaar", "somvar"],
  mangalvaar: ["मंगल", "मंगळ", "ಮಂಗಳ", "செவ்வா", "మంగళ", "ਮੰਗਲ", "মঙ্গল", "મંગળ", "ചൊവ്വ", "ମଙ୍ଗଳ", "tuesday", "mangalvaar", "mangalvar"],
  budhvaar: ["बुध", "ಬುಧ", "புதன்", "బుధ", "ਬੁੱਧ", "ਬੁਧ", "বুধ", "બુધ", "ബുധ", "ବୁଧ", "wednesday", "budhvaar", "budhvar", "budhwar"],
  guruvaar: ["गुरु", "बृहस्पति", "ಗುರು", "வியாழ", "గురు", "ਵੀਰ", "বৃহস্পতি", "ગુરુ", "വ്യാഴ", "ଗୁରୁ", "thursday", "guruvaar", "guruvar"],
  shukravaar: ["शुक्र", "ಶುಕ್ರ", "வெள்ளி", "శుక్ర", "ਸ਼ੁੱਕਰ", "ਸ਼ੁਕਰ", "শুক্র", "શુક્ર", "വെള്ളി", "ଶୁକ୍ର", "friday", "shukravaar", "shukravar"],
  shanivaar: ["शनि", "ಶನಿ", "சனி", "శని", "ਸ਼ਨੀ", "ਸ਼ਨਿ", "শনি", "શનિ", "ശനി", "ଶନି", "saturday", "shanivaar", "shanivar"],
};
/** Words for one day only. Where a word can also mean yesterday, `tense` stays unclear and the app asks. */
const NEAR: { word: Word; clear: string[]; unclear: string[] }[] = [
  { word: "aaj", clear: ["आज", "ಇಂದು", "ಇವತ್ತು", "இன்று", "இன்னைக்கு", "ఈరోజు", "ఈ రోజు", "ఇవాళ", "ਅੱਜ", "আজ", "આજે", "ഇന്ന്", "ଆଜି", "today", "aaj"], unclear: [] },
  { word: "kal", clear: ["उद्या", "ನಾಳೆ", "நாளை", "நாளைக்கு", "రేపు", "ਭਲਕੇ", "আগামীকাল", "આવતીકાલ", "നാളെ", "ଆସନ୍ତାକାଲି", "tomorrow"],
    unclear: ["कल", "ਕੱਲ੍ਹ", "ਕੱਲ", "কাল", "કાલે", "କାଲି", "kal"] },
  { word: "parso", clear: ["परवा", "ನಾಡಿದ್ದು", "நாளை மறுநாள்", "ఎల్లుండి", "മറ്റന്നാൾ", "day after tomorrow"],
    unclear: ["परसों", "ਪਰਸੋਂ", "পরশু", "પરમદિવસે", "ପରଦିନ", "parso", "parson"] },
];
const YESTERDAY = ["काल ", "ನಿನ್ನೆ", "நேற்று", "నిన్న", "গতকাল", "ગઈકાલ", "ഇന്നലെ", "ଗତକାଲି", "yesterday"];

const has = (text: string, word: string) =>
  new RegExp(`(?<![\\p{L}\\p{M}])${word}`, "iu").test(text) && (!/^[a-z]/i.test(word) || new RegExp(`\\b${word}\\b`, "i").test(text));

/** Every day word in the text. More than one means the text doesn't name one clear day. */
export function dayWords(text: string): { word: Word; tense: DayMention["tense"] }[] {
  const found = new Map<Word, DayMention["tense"]>();
  for (const word of WEEKDAYS as Word[]) if (WEEK[word].some((w) => has(text, /^[a-z]/.test(w) ? w : w + DAY))) found.set(word, "future");
  let rest = text;
  for (const { word, clear, unclear } of NEAR.toReversed()) { // longest first: "நாளை மறுநாள்" holds "நாளை"
    const sure = clear.find((w) => has(rest, w));
    const maybe = sure ? undefined : unclear.find((w) => has(rest, w));
    if (!sure && !maybe) continue;
    found.set(word, sure ? "future" : "unclear");
    rest = rest.replace(new RegExp(sure ?? maybe!, "giu"), " ");
  }
  if (YESTERDAY.some((w) => has(`${text} `, w))) found.set("kal", "past");
  return [...found].map(([word, tense]) => ({ word, tense }));
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const HINDI_MONTHS = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

function real(y: number, m: number, d: number): string | null {
  const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const date = new Date(iso + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null; // no 31 February
}

/** Whole dates such as "30/12/2026" or "30 Dec 2026", day first as in India. A date without a year isn't here. */
export function writtenDates(text: string): string[] {
  const t = plainDigits(text);
  const dates = [
    ...[...t.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)].map((m) => real(+m[1], +m[2], +m[3])),
    ...[...t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d)\b/g)].map((m) => real(+m[3], +m[2], +m[1])),
    ...[...t.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9}|[\u0900-\u097F]+),?\s+(20\d\d)\b/gi)].map((m) => {
      const month = Math.max(MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), HINDI_MONTHS.indexOf(m[2]));
      return month < 0 ? null : real(+m[3], month + 1, +m[1]);
    }),
  ];
  return [...new Set(dates.filter((d) => d !== null))];
}

/**
 * Checks a day that a model picked against the words that are really there.
 * If the words name a different day, or two days, there is no day, and the app asks.
 */
export function agreedDay(picked: DayMention, text: string): DayMention {
  const none: DayMention = { word: null, inDays: null, dayOfMonth: null, tense: "unclear" };
  const words = dayWords(text);
  if (words.length === 0) return picked;
  if (words.length > 1) return picked.word !== null && words.some((w) => w.word === picked.word && w.tense !== "past") ? picked : none;
  const [{ word, tense }] = words;
  if (tense === "past") return none;
  if (picked.word !== null) return picked.word === word ? picked : none;
  if (picked.inDays !== null || picked.dayOfMonth !== null) return picked; // "budhvaar, 30 tarikh": resolved by the caller
  return tense === "future" ? { ...none, word, tense } : none;
}
