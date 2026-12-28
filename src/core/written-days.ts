// Finds days that people write or say, in multiple scripts. It only recognises words. dates.ts still decides the date.
import type { DayMention } from "../contracts/types.ts";
import { WEEKDAYS } from "./dates.ts";
import { plainDigits } from "./languages.ts";

type Word = NonNullable<DayMention["word"]>;
/** "Day" in each script. "सोम" must be followed by it, or the name Somesh would be a Monday. */
const DAY = "[\\p{L}\\p{M}]{0,5}(?:वार|ವಾರ|கிழமை|వార|ਵਾਰ|বার|વાર|ാഴ്ച|ବାର)";
/** Beginnings of words, because Indian languages add endings: "బుధవారం", "బుధవారానికి". In Roman letters, people type "somwar" as often as "somvaar". */
const WEEK: Record<Word, string[]> = {
  ravivaar: ["रवि", "इत", "ಭಾನು", "ಆದಿತ್ಯ", "ஞாயிறு", "ஞாயிற்று", "ఆది", "ਐਤ", "রবি", "રવિ", "ഞായ", "ରବି", "sunday", "ravi[vw]aa?r", "it[vw]aa?r"],
  somvaar: ["सोम", "ಸೋಮ", "திங்கள்", "திங்கட்", "సోమ", "ਸੋਮ", "সোম", "સોમ", "തിങ്ക", "ସୋମ", "monday", "som[vw]aa?r"],
  mangalvaar: ["मंगल", "मंगळ", "ಮಂಗಳ", "செவ்வா", "మంగళ", "ਮੰਗਲ", "মঙ্গল", "મંગળ", "ചൊവ്വ", "ମଙ୍ଗଳ", "tuesday", "mangal[vw]aa?r"],
  budhvaar: ["बुध", "ಬುಧ", "புதன்", "బుధ", "ਬੁੱਧ", "ਬੁਧ", "বুধ", "બુધ", "ബുധ", "ବୁଧ", "wednesday", "budh[vw]aa?r"],
  guruvaar: ["गुरु", "बृहस्पति", "ಗುರು", "வியாழ", "గురు", "ਵੀਰ", "বৃহস্পতি", "ગુરુ", "വ്യാഴ", "ଗୁରୁ", "thursday", "guru?[vw]aa?r"],
  shukravaar: ["शुक्र", "ಶುಕ್ರ", "வெள்ளி", "శుక్ర", "ਸ਼ੁੱਕਰ", "ਸ਼ੁਕਰ", "শুক্র", "શુક્ર", "വെള്ളി", "ଶୁକ୍ର", "friday", "shukra?[vw]aa?r"],
  shanivaar: ["शनि", "ಶನಿ", "சனி", "శని", "ਸ਼ਨੀ", "ਸ਼ਨਿ", "শনি", "શનિ", "ശനി", "ଶନି", "saturday", "shani[vw]aa?r"],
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

// Long weekday names from Node 24 ICU, Sunday first. Only match whole words.
const localWeek = [
  /(?<![\p{L}\p{M}])(?:आर्त|रविवार|রবিবার|રવિવાર|ಭಾನುವಾರ|ഞായറാഴ്‌ച|ରବିବାର|ਐਤਵਾਰ|ஞாயிறு|ఆదివారం|দেওবাৰ|اتوار|आइतबार|आयतार|اَتھوار|آچر|रविवासरः|ᱥᱤᱸᱜᱮ|নোংমাইজিং|रबिबार|रवि दिन|ऐतबार)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:सू|सोमवार|সোমবার|સોમવાર|ಸೋಮವಾರ|തിങ്കളാഴ്‌ച|ସୋମବାର|ਸੋਮਵਾਰ|திங்கள்|సోమవారం|সোমবাৰ|پیر|सोमबार|सोमार|ژٔندرٕروار|سومر|सोमवासरः|ᱚᱛᱮ|নিংথৌকাবা|समबार|सोम दिन)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:मं|मंगलवार|মঙ্গলবার|મંગળવાર|ಮಂಗಳವಾರ|ചൊവ്വാഴ്‌ച|मंगळवार|ମଙ୍ଗଳବାର|ਮੰਗਲਵਾਰ|செவ்வாய்|మంగళవారం|মঙ্গলবাৰ|منگل|मङ्गलबार|मंगळार|بۆموار|اڱارو|मंगलवासरः|ᱵᱟᱞᱮ|লৈবাকপোকপা|मंगलबार|मंगल दिन)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:बु॒ध|बुधवार|বুধবার|બુધવાર|ಬುಧವಾರ|ബുധനാഴ്‌ച|ବୁଧବାର|ਬੁੱਧਵਾਰ|புதன்|బుధవారం|বুধবাৰ|بدھ|बुधबार|بودوار|اربع|बुधवासरः|ᱥᱟᱹᱜᱩᱱ|য়ুমশকৈশা|बुध दिन)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:विस|गुरुवार|বৃহস্পতিবার|ગુરુવાર|ಗುರುವಾರ|വ്യാഴാഴ്‌ച|ଗୁରୁବାର|ਵੀਰਵਾਰ|வியாழன்|గురువారం|বৃহস্পতিবাৰ|جمعرات|बिहिबार|बिरेस्तार|برؠسوار|خميس|गुरुवासर:|ᱥᱟᱹᱨᱫᱤ|শগোলশেন|बिस्थिबार|बृहस्पति दिन|बीरबार)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:जुम|शुक्रवार|শুক্রবার|શુક્રવાર|ಶುಕ್ರವಾರ|വെള്ളിയാഴ്‌ച|ଶୁକ୍ରବାର|ਸ਼ੁੱਕਰਵਾਰ|வெள்ளி|శుక్రవారం|শুক্ৰবাৰ|جمعہ|शुक्रबार|शुक्रार|جُمہ|جمعو|शुक्रवासरः|ᱡᱟᱹᱨᱩᱢ|ইরাই|सुुखुरबार|शुक्र दिन)(?![\p{L}\p{M}])/u,
  /(?<![\p{L}\p{M}])(?:छंछ|शनिवार|শনিবার|શનિવાર|ಶನಿವಾರ|ശനിയാഴ്‌ച|ଶନିବାର|ਸ਼ਨੀਵਾਰ|சனி|శనివారం|শনিবাৰ|ہفتہ|शनिबार|शेनवार|بٹوار|ڇنڇر|शनिवासरः|ᱧᱩᱦᱩᱢ|থাংজ|सनिबार|शनि दिन)(?![\p{L}\p{M}])/u,
];
// Inflected forms in the conversation suggestions.
const regionalWednesday = /(?<![\p{L}\p{M}])(?:বুধবাৰে|بدھ|बुधबारसम्म|बुधवारा|بُدوار|اربع|बुधवासरपर्यन्तं|ᱥᱟᱹᱜᱩᱱ ᱢᱟᱦᱟᱸ|ꯌꯨꯝꯁꯀꯩꯁ|बुधबारसिम|बुध दिन|बुधवार|बुधबार|বুধবাৰ|بودوار|বুধবার|बुधवासरः|ᱥᱟᱹᱜᱩᱱ|য়ুমশকৈশা)(?![\p{L}\p{M}])/u;

/** Every day word in the text. More than one means the text doesn't name one clear day. */
export function dayWords(text: string): { word: Word; tense: DayMention["tense"] }[] {
  const found = new Map<Word, DayMention["tense"]>();
  for (const word of WEEKDAYS as Word[]) if (WEEK[word].some((w) => has(text, /^[a-z]/.test(w) ? w : w + DAY))) found.set(word, "future");
  const normalized = text.normalize("NFC");
  localWeek.forEach((pattern, i) => { if (pattern.test(normalized)) found.set(WEEKDAYS[i] as Word, "future"); });
  if (regionalWednesday.test(text)) found.set("budhvaar", "future");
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

export function realDate(y: number, m: number, d: number): string | null {
  const iso = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const date = new Date(iso + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null; // no 31 February
}

/** Whole dates such as "30/12/2026" or "30 Dec 2026", day first as in India. Dates without a year are in months.ts. */
export function writtenDates(text: string): string[] {
  const t = plainDigits(text);
  const dates = [
    ...[...t.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)].map((m) => realDate(+m[1], +m[2], +m[3])),
    ...[...t.matchAll(/\b(\d{1,2})[/.-](\d{1,2})[/.-](20\d\d)\b/g)].map((m) => +m[1] <= 12 && +m[2] <= 12 && +m[1] !== +m[2] ? null : realDate(+m[3], +m[2], +m[1])),
    ...[...t.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9}|[\u0900-\u097F]+),?\s+(20\d\d)\b/gi)].map((m) => {
      const month = Math.max(MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), HINDI_MONTHS.indexOf(m[2]));
      return month < 0 ? null : realDate(+m[3], month + 1, +m[1]);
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
  if (words.length > 1) return none;
  const [{ word, tense }] = words;
  if (tense === "past") return none;
  if (picked.word !== null) return picked.word === word ? picked : none;
  if (picked.inDays !== null || picked.dayOfMonth !== null) return picked; // "budhvaar, 30 tarikh": resolved by the caller
  return tense === "future" ? { ...none, word, tense } : none;
}
