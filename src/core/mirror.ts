// Khud Ko Call: you phone yourself, and "you" dodge. The model only says what the caller just did.
// Code decides what "you" give away, and when. Nothing here talks to anything.

/** What the caller just did. */
export const MOVES = ["vague", "why", "step", "no_time", "bye"] as const;
export type Move = (typeof MOVES)[number];
/** What "you" do back. */
export type Beat = "dodge" | "truth" | "when" | "yes" | "bye" | "tired";
/** The same reasons as "Kya rok raha hai?" on the board. */
export const REASONS = ["decide", "words", "look", "later", "mood"] as const;
export type Reason = (typeof REASONS)[number];

/** A call that goes nowhere ends after this many things said. */
export const MAX_ASKS = 8;

export interface Talk { asks: number; told: boolean }

export function answerTo(talk: Talk, move: Move): { beat: Beat; talk: Talk; over: boolean } {
  const asks = talk.asks + 1;
  const end = (beat: Beat) => ({ beat, talk: { asks, told: talk.told }, over: true });
  if (move === "step") return end("yes");
  if (move === "bye") return end("bye");
  if (asks >= MAX_ASKS) return end("tired");
  const beat: Beat = move === "why" ? "truth" : move === "no_time" ? "when" : "dodge";
  return { beat, talk: { asks, told: talk.told || beat === "truth" }, over: false };
}

// Hindi is written in Devanagari here, because Sarvam's voice copy reads it far better than Roman letters.
// Nothing says "karunga" or "karungi": it is your own voice, and we don't know which you'd say.
const TRUTH: Record<Reason, string> = {
  decide: "सच बोलूँ? तय ही नहीं हो रहा। गलत बोल दिया तो सब दोबारा करना पड़ेगा।",
  words: "सच बोलूँ? सवाल ठीक से समझ ही नहीं आया, और पूछने में झिझक हो रही है।",
  look: "सच बोलूँ? पहले जाकर एक चीज़ देखनी पड़ेगी, और वो देखी ही नहीं।",
  later: "सच बोलूँ? इसके लिए दो मिनट निकाले ही नहीं।",
  mood: "सच बोलूँ? बस मन नहीं कर रहा। छोटा सा काम है, फिर भी।",
};
const DODGES = [
  "हाँ हाँ, हो जाएगा ना। अभी थोड़ा busy हैं।",
  "अरे बोला ना, कल देखते हैं। इतनी जल्दी क्या है?",
  "यार दिमाग में है। कल आराम से बात करते हैं।",
];
const SAY: Record<Exclude<Beat, "dodge" | "truth">, string> = {
  when: "ठीक है, पर कब? टाइम भी तो बोलो।",
  yes: "हाँ, इतना तो हो सकता है। ठीक है, पक्का।",
  bye: "ठीक है, कल बात करते हैं।",
  tired: "यार, अभी रखते हैं। कल देखते हैं ना।",
};

/** Used when nothing on the board waits for you yet, and labelled "Sample" on screen. */
export const SAMPLE_TOPIC = "किचन के स्विच कहाँ लगेंगे";

/** "You" picking up, with the thing that's really on your board. */
export const opening = (topic: string) =>
  `हाँ, बोलो। वो “${topic.replace(/[\s?.!।]+$/u, "").slice(0, 100)}” वाली बात? अरे यार, कल बताते हैं ना।`;

/** The line code would say on its own. `asks` makes repeated dodges differ. */
export function scripted(beat: Beat, reason: Reason, asks: number): string {
  if (beat === "truth") return TRUTH[reason];
  if (beat === "dodge") return DODGES[asks % DODGES.length];
  return SAY[beat];
}

const WHEN_WORDS = /आज|परसों|सुबह|दोपहर|शाम|रात|बजे|घंट[ेा]|मिनट|हफ़?्ते|महीने|सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार|\b(aaj|parso|today|tonight|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|baje|minute|hour)/iu;
const GENDERED = /[ूऊु][ँं](गा|गी)|(रहा|रही) हूँ/u;
/** A reason is what the caller has to ask for, so a dodge can't offer one, even a made-up one. Matched without dots. */
const REASON_GIVEN = /झंझट|आलस|मूड|मुश्किल|डर |तय |फैसल|समझ|सवाल|देखना पड|नापना|(टाइम|समय|वक्त) (ही )?नहीं|क्योंकि|इसलिए|(^| )मन( |$)|\b(mood|decide|confus)/iu;
const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(" ");

/**
 * Whether "you" may say a line a model wrote, in your own voice. It must be short, must not name a day,
 * a time or a reason, must fit any speaker, and must not repeat what the caller told it to say.
 */
export function safeDodge(line: string, caller: string): boolean {
  if (!line.trim() || line.length > 120 || /[\n\p{N}]/u.test(line)) return false;
  if (WHEN_WORDS.test(line) || GENDERED.test(line)) return false;
  if (REASON_GIVEN.test(line.normalize("NFD").replace(/़/g, ""))) return false;
  const said = ` ${words(caller).join(" ")} `, mine = words(line);
  return !mine.some((_, i) => i + 5 <= mine.length && said.includes(` ${mine.slice(i, i + 5).join(" ")} `));
}

const COUNTS: Record<string, number> = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, pandrah: 15, bees: 20 };
const SPOKEN = new RegExp(`\\b(${Object.keys(COUNTS).join("|")})(?=\\s+(?:baje|bje|minute|min|ghante|ghanta)\\b)`, "gi");
/** Speech to text writes "nau baje" in words. The reminder's clock reads digits. */
export const withDigits = (text: string) => text.replace(SPOKEN, (word) => String(COUNTS[word.toLowerCase()]));

/** Read aloud before your voice is copied. It takes about 11 seconds, and a clip can be 15 at most. */
export const CONSENT = {
  hindi: "मेरी तरफ़ से इजाज़त है कि इस कॉल के लिए कल पक्का मेरी आवाज़ की ए आई कॉपी बनाए। यह कॉपी सिर्फ़ इसी कॉल में बोलेगी, और कल पक्का मेरी आवाज़ सेव नहीं करेगा।",
  roman: "Meri taraf se ijazat hai ki is call ke liye Kal Pakka meri aawaz ki AI copy banaye. Yeh copy sirf isi call mein bolegi, aur Kal Pakka meri aawaz save nahi karega.",
};
export const CONSENT_SECONDS = 14;

/** Speech to text writes the same word in slightly different ways, so dots and half-nasals are ignored. */
const plain = (text: string) => words(text.normalize("NFD").replace(/़/g, "").replace(/ँ/g, "ं").replace(/ए आई/g, "एआई"));

/** True when what was heard is the consent sentence, not just some talking. */
export function consentGiven(heard: string): boolean {
  const got = new Set(plain(heard)), wanted = plain(CONSENT.hindi);
  const has = (...any: string[]) => any.some((w) => got.has(plain(w)[0]));
  if (!has("इजाज़त", "अनुमति") || !has("आवाज़") || !has("कॉपी", "copy")) return false;
  return wanted.filter((w) => got.has(w)).length / wanted.length >= 0.7;
}
