import type { Lang } from "../contracts/extras.ts";
import { forDocs } from "./languages.ts";

// Keep the editable fields verbatim. A translation model must never infer a deadline.
const labels: Partial<Record<Lang, [string, string, string, string]>> = {
  "en-IN": ["Who", "Work", "Due date", "No date confirmed"],
  "hi-IN": ["कौन", "काम", "तारीख", "तारीख अभी तय नहीं है"],
  "bn-IN": ["কে", "কাজ", "তারিখ", "তারিখ এখনও ঠিক হয়নি"],
  "ta-IN": ["யார்", "வேலை", "தேதி", "தேதி இன்னும் முடிவாகவில்லை"],
  "te-IN": ["ఎవరు", "పని", "తేదీ", "తేదీ ఇంకా ఖరారు కాలేదు"],
  "kn-IN": ["ಯಾರು", "ಕೆಲಸ", "ದಿನಾಂಕ", "ದಿನಾಂಕ ಇನ್ನೂ ನಿಗದಿಯಾಗಿಲ್ಲ"],
  "mr-IN": ["कोण", "काम", "तारीख", "तारीख अजून ठरलेली नाही"],
  "pa-IN": ["ਕੌਣ", "ਕੰਮ", "ਤਾਰੀਖ", "ਤਾਰੀਖ ਅਜੇ ਤੈਅ ਨਹੀਂ ਹੋਈ"],
  "gu-IN": ["કોણ", "કામ", "તારીખ", "તારીખ હજી નક્કી નથી"],
  "ml-IN": ["ആര്", "ജോലി", "തീയതി", "തീയതി ഇതുവരെ തീരുമാനിച്ചിട്ടില്ല"],
  "od-IN": ["କିଏ", "କାମ", "ତାରିଖ", "ତାରିଖ ଏଯାଏଁ ସ୍ଥିର ହୋଇନାହିଁ"],
};

export function spokenReview(lang: Lang, name: string, title: string, due: string | null) {
  const words = labels[lang];
  if (!words) return null;
  const [who, work, date, unknown] = words;
  const day = due && new Intl.DateTimeFormat(forDocs(lang), {
    day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
  }).format(new Date(due + "T00:00:00Z"));
  return `${who}: ${name}. ${work}: ${title}. ${day ? date + ": " + day : unknown}.`;
}
