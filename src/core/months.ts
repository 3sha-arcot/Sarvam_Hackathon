// Finds dates with a number in them: "30 December", "Jan 15", "4 tarikh". It only reads what is written.
// src/understand/day.ts compares it with what Prism understood, and asks when they don't agree.
import { addDays, resolveDate } from "./dates.ts";
import { plainDigits } from "./languages.ts";
import { realDate, writtenDates } from "./written-days.ts";

/** English and Roman names are whole words. Indian ones are beginnings, because endings are added: "ஜனவரிக்குள்". */
const NAMES: [roman: string, indian: string][] = [
  ["jan(?:uary)?|jan[uvw]+ar[iy]", "जनवरी|जानेवारी|জানুয়|ஜனவரி|జనవరి|ಜನವರಿ|ജനുവരി|જાન્યુઆરી|ਜਨਵਰੀ|ଜାନୁଆ|ଜାନୁୟା"],
  ["feb(?:r?uary)?|far[vw]ari", "फरवरी|फ़रवरी|फेब्रुवारी|ফেব্রু|பிப்ரவரி|ఫిబ్రవరి|ಫೆಬ್ರವರಿ|ഫെബ്രുവരി|ફેબ્રુઆરી|ਫਰਵਰੀ|ਫ਼ਰਵਰੀ|ଫେବୃ|ଫେବ୍ରୁ"],
  ["mar(?:ch)?", "मार्च|মার্চ|மார்ச்|మార్చ|ಮಾರ್ಚ|മാർച്ച|માર્ચ|ਮਾਰਚ|ମାର୍ଚ"],
  ["apr(?:il)?|aprail", "अप्रैल|एप्रिल|এপ্রিল|ஏப்ரல்|ఏప్రిల్|ಏಪ್ರಿಲ್|ഏപ്രി|એપ્રિલ|ਅਪ੍ਰੈਲ|ଅପ୍ରେଲ|ଏପ୍ରିଲ"],
  ["may|mai", String.raw`(?:मई|मे|মে|மே|మే|ಮೇ|മേയ്|മെയ്|મે|ਮਈ|ମଇ)(?![\p{L}\p{M}])`],
  ["june?|joon", "जून(?!ि)|জুন(?!ি)|ஜூன்|జూన్|ಜೂನ್|ജൂൺ|ജൂണ|જૂન(?!િ)|ਜੂਨ(?!ੀ)|ଜୁନ(?!ି)"], // not "junior"
  ["jul(?:y|ai)?", "जुलाई|जुलै|জুলাই|ஜூலை|జూలై|జులై|ಜುಲೈ|ജൂലൈ|જુલાઈ|ਜੁਲਾਈ|ଜୁଲାଇ"],
  ["aug(?:ust)?|agast", "अगस्त|ऑगस्ट|আগস্ট|আগষ্ট|ஆகஸ்ட|ఆగస్ట|ಆಗಸ್ಟ|ഓഗസ്റ്റ|ആഗസ്റ്റ|ઑગસ્ટ|ઓગસ્ટ|ਅਗਸਤ|ଅଗଷ୍ଟ"],
  ["sept?(?:ember)?|sitamb[ae]r", "सितंबर|सितम्बर|सप्टेंबर|সেপ্টেম্বর|செப்டம்ப|సెప్టెంబ|ಸೆಪ್ಟೆಂಬ|സെപ്റ്റംബ|സെപ്തംബ|સપ્ટેમ્બર|ਸਤੰਬਰ|ସେପ୍ଟେମ୍ବର"],
  ["oct(?:ober)?|a[ck]tub[ae]r", "अक्टूबर|अक्तूबर|ऑक्टोबर|অক্টোবর|அக்டோப|అక్టోబ|ಅಕ್ಟೋಬ|ഒക്ടോബ|ઑક્ટોબર|ઓક્ટોબર|ਅਕਤੂਬਰ|ଅକ୍ଟୋବର"],
  ["nov(?:ember)?|nav[ae]mb[ae]r", "नवंबर|नवम्बर|नोव्हेंबर|নভেম্বর|நவம்ப|నవంబ|ನವೆಂಬ|നവംബ|નવેમ્બર|ਨਵੰਬਰ|ନଭେମ୍ବର"],
  ["dec(?:ember)?|d[ie]s[ae]mb[ae]r", "दिसंबर|दिसम्बर|डिसेंबर|ডিসেম্বর|டிசம்ப|డిసెంబ|ಡಿಸೆಂಬ|ഡിസംബ|ડિસેમ્બર|ਦਸੰਬਰ|ଡିସେମ୍ବର"],
];
const words = NAMES.map(([roman, indian]) =>
  String.raw`(?:(?:${roman})(?![\p{L}\p{M}])|(?:${indian})[\p{L}\p{M}\u200c\u200d]*)`.normalize("NFC"));
const MONTH = String.raw`(?<![\p{L}\p{M}])(${words.join("|")})\.?`;
const exact = words.map((w) => new RegExp(`^${w}$`, "iu"));
const TARIKH = String.raw`(?:taa?r(?:i|ee)(?:kh|k|q)|तारीख|तारखे|তারিখ|தேதி|తేదీ|తారీఖు|ತಾರೀಖು|ತಾರೀಕು|തീയതി|તારીખ|ਤਾਰੀਖ|ତାରିଖ)[\p{L}\p{M}]*`.normalize("NFC");
const NUMBER = String.raw`(?<![\d/.])(\d{1,2})(?:st|nd|rd|th|শে|ই|লা|রা|ঠা)?`;
const YEAR = String.raw`(?:,?\s+(20\d\d)(?!\d))?`;

const ISO = /(?<!\d)20\d\d-\d\d-(\d\d)(?!\d)/g;
const NUMERIC = /(?<!\d)(\d{1,2})(?:\/(\d{1,2})(?:\/\d{2,4})?|[.-](\d{1,2})[.-]\d{2,4})(?!\d)/g;
/** "30 December", "30th of Dec 2026", "4 tarikh March", "৩০শে ডিসেম্বর". */
const DAY_FIRST = new RegExp(String.raw`${NUMBER}(?:\s+(?:of|${TARIKH}))?[\s-]+${MONTH}${YEAR}`, "giu");
/** "Dec 30", "March ki 4 tarikh". Not the time in "December 10:30". */
const MONTH_FIRST = new RegExp(String.raw`${MONTH}(?:\s+(?:ki|ke|की|के))?[\s-]+(\d{1,2})(?![\d]|[:.]\d)(?:st|nd|rd|th)?${YEAR}`, "giu");
const PLAIN = new RegExp(String.raw`${NUMBER}\s*${TARIKH}`, "giu");
const ALONE = new RegExp(MONTH, "giu");
/** Without a number beside them, these are too often another word: "may be", "main", "mar gaya", "meri jaan". */
const NOT_ALONE = /^(?:may|mai|mar|jan|sep|मे|মে|மே|మే|ಮೇ|મે)\.?$/iu;

/** 1 to 12. 0 is "may", "mai" and "मे", which can also be "might", "I" and "in", so we ask. */
const monthOf = (word: string) =>
  /^(?:may|mai|मे)$/iu.test(word) && !/^(?:May|MAY)$/.test(word) ? 0 : exact.findIndex((e) => e.test(word)) + 1;

const HALF_YEAR = 183;
/** The next time it comes round. Null if that's over six months away: in December, "20 November" is over, or a mistake. */
export function nextDate(n: number, month: number, saidOn: string): string | null {
  const year = Number(saidOn.slice(0, 4));
  return [year, year + 1].map((y) => realDate(y, month, n)).find((d) => d && d >= saidOn && d <= addDays(saidOn, HALF_YEAR)) ?? null;
}

/** `date` is null when it isn't clear, or when nobody knows when it was said. */
export interface WrittenDate { n: number; date: string | null; hasMonth: boolean }

/** Every date in the text, and the months that have no number beside them, as in "tees December". */
export function datesIn(text: string, saidOn: string | null): { dates: WrittenDate[]; alone: number[] } {
  const dates: WrittenDate[] = [];
  let rest = plainDigits(text.normalize("NFC"));
  const take = (pattern: RegExp, read: (...m: string[]) => WrittenDate[]) => {
    rest = rest.replace(pattern, (...m) => { dates.push(...read(...m)); return " | "; });
  };
  const named = (n: string, word: string, year?: string): WrittenDate[] => {
    const month = monthOf(word);
    const date = month === 0 ? null : year ? realDate(Number(year), month, Number(n)) : saidOn && nextDate(Number(n), month, saidOn);
    return [{ n: Number(n), date, hasMonth: true }];
  };
  take(ISO, (all, n) => [{ n: Number(n), date: writtenDates(all)[0] ?? null, hasMonth: true }]);
  // "05/01/2027" could be May or January, and "3/4" could be a size. So neither number gets a date.
  take(NUMERIC, (all, a, b, c) => {
    const [date] = writtenDates(all);
    return (date ? [a] : [a, b ?? c]).map((n) => ({ n: Number(n), date: date ?? null, hasMonth: true }));
  });
  take(DAY_FIRST, (_, n, word, year) => named(n, word, year));
  take(MONTH_FIRST, (_, word, n, year) => named(n, word, year));
  take(PLAIN, (_, n) => [{
    n: Number(n), hasMonth: false,
    date: saidOn && resolveDate({ word: null, inDays: null, dayOfMonth: Number(n), tense: "future" }, saidOn),
  }]);
  const alone = [...rest.matchAll(ALONE)].map((m) => m[1]).filter((w) => !NOT_ALONE.test(w)).map(monthOf);
  return { dates, alone: [...new Set(alone)] };
}
