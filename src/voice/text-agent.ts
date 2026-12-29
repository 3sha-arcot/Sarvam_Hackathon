import "server-only";
import { z } from "zod";
import type { Lang } from "../contracts/extras.ts";
import type { Turn } from "../contracts/types.ts";
import { aboutTheWork, callLine, onlyBefore, ruledOut } from "../core/call-words.ts";
import { LANGUAGES } from "../core/languages.ts";
import { addDays, resolveDate } from "../core/dates.ts";
import { dayWords } from "../core/written-days.ts";
import { fill, GREETING, INSTRUCTIONS } from "../../agent/prompt.ts";
import { forAgent, weekday } from "./script.ts";

const END = "[end]";

/** The voice agent hangs up by itself. In text, the model has to tell us. */
const TYPING_NOTE = `

# This is a typed chat
Write in the same letters they use. If they write "kal", don't answer in Devanagari.
When you end the call, finish that message with ${END}`;

/** Extra tone note for the Bahana Challenge game: same agent and rules, brisk and playful. */
const GAME_NOTE = `

# This is the Bahana Challenge
The person is playing a shopkeeper trying to dodge giving a date. Stay warm, polite and playful, never rude or pushy. Always use "aap". Keep replies extra crisp so they have a fair shot at escaping or getting pinned down in 45 seconds.`;

const Reply = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().min(1) }) })).min(1),
});

// "Kya main ek din pehle aapko yaad dila doon?"
const OFFER = /[^.?!।]*(yaad dila|याद दिला)[^.?!।]*\?\s*/i;

/**
 * "Shall I remind you a day before?" makes no sense if the work is due tomorrow, or if we offered it last time.
 * The script says so, but the model asked anyway, 12 times out of 12. So code takes the question out and ends the chat.
 */
export function withoutOddReminder(reply: string, variables: Record<string, string>): string | null {
  if (!OFFER.test(reply)) return null;
  const rest = reply.replace(OFFER, "").trim();
  const dueSoon = new RegExp(`\\b(aaj|kal|${weekday(variables.today, 1)})\\b|आज|कल`, "i").test(rest);
  if (!dueSoon && forAgent(variables).offer_reminder === "yes") return null;
  return `${rest.replace(/[\s,?]+$/, ".")} Dhanyavaad.`.replace(/^\.? /, "");
}

const WEEK_LIST = [/ravi?[vw]aa?r|it[vw]aa?r|sunday|रविवार|इतवार/, /som[vw]aa?r|monday|सोमवार/, /mangal[vw]aa?r|tuesday|मंगलवार/, /budh[vw]aa?r|wednesday|बुधवार/,
  /guru?[vw]aa?r|thursday|गुरुवार/, /shukra?[vw]aa?r|friday|शुक्रवार/, /shani[vw]aa?r|saturday|शनिवार/].map((r) => new RegExp(r.source, "iu"));
const WEEK = WEEK_LIST.map((r) => r.source).join("|");
const HINDI_WEEK = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
const NEAR = "aaj|kal|parso|आज|कल|परसों";
const AFTER: Record<string, number> = { aaj: 0, kal: 1, parso: 2, आज: 0, कल: 1, परसों: 2 };
const JOIN = "[\\s,(]+(?:(?:yaani|matlab|ko|hai|यानी|मतलब|को)[\\s,]+){0,2}";
// "Kal ya parso, matlab mangalvaar ya budhvaar" names each day in turn, so "parso, mangalvaar" there is no mistake.
const KAL_MONDAY = new RegExp(`(?<!(?:${NEAR}) (?:ya|या) )(?<![\\p{L}\\p{M}])(${NEAR})(${JOIN})(${WEEK})(?![\\p{L}\\p{M}])`, "giu");
const MONDAY_KAL = new RegExp(`(?<![\\p{L}\\p{M}])(${WEEK})([\\s,(]+(?:yaani|matlab|यानी|मतलब)[\\s,]+)(${NEAR})(?![\\p{L}\\p{M}])`, "giu");

/** Told that "kal" is Monday, the model said it back on a Monday. The calendar isn't up for discussion, so code puts it right. */
export function rightWeekday(reply: string, today: string): string {
  const name = (near: string) => {
    const day = weekday(today, AFTER[near.toLowerCase()]);
    return /[ऀ-ॿ]/.test(near) ? HINDI_WEEK[Array.from({ length: 7 }, (_, i) => weekday("2026-12-27", i)).indexOf(day)] : day;
  };
  const right = (said: string, near: string) => (weekdayIndex(said) === weekdayIndex(name(near)) ? said : name(near));
  return reply.replace(KAL_MONDAY, (_, near: string, join: string, day: string) => near + join + right(day, near))
    .replace(MONDAY_KAL, (_, day: string, join: string, near: string) => right(day, near) + join + near);
}
const weekdayIndex = (word: string) => WEEK_LIST.findIndex((r) => r.test(word));

const WHICH_ONE = /\b(dono|in|inme|inmein|parso|kal|vaar) ?(mein|me)? se\b|kaun ?s[ae] ek|में से|कौन सा एक/i;

const OR = /(?<![\p{L}\p{M}])(ya|or|या)(?![\p{L}\p{M}])/iu;
const BOTH = /(?<![\p{L}\p{M}])(bhi|भी)(?![\p{L}\p{M}])[^]*(?<![\p{L}\p{M}])(bhi|भी)(?![\p{L}\p{M}])/iu;
/** "Kal ya parso", or "kal bhi aa sakta hai aur parson bhi". "Kal bhi nahi, parso bhi nahi" is neither of them. */
const eitherDay = (text: string) => (OR.test(text) && dayWords(text).length > 1) || (BOTH.test(text) && dayWords(aboutTheWork(text)).length > 1);

/** "Kal ya parso" isn't a day yet. It said "dono theek hain" and hung up, so code asks once which of the two it is. */
export function askWhichOne(reply: string, turns: Turn[]): string | null {
  const said = turns.findLast((t) => t.who === "contact")?.text ?? "";
  const asks = reply.includes("?") && !OFFER.test(reply);
  if (!eitherDay(said) || asks) return null;
  if (turns.some((t) => t.who === "agent" && WHICH_ONE.test(t.text))) return null;
  return /[ऀ-ॿ]/.test(said) ? "दोनों में से कौन सा एक दिन पक्का मानूँ?" : "Dono mein se kaunsa ek din pakka maanun?";
}

const datesIn = (text: string, today: string) => {
  const days = new Set(dayWords(text).map(({ word }) => resolveDate({ word, inDays: null, dayOfMonth: null, tense: "future" }, today)).filter((d) => d !== null));
  if (days.has(today)) days.delete(addDays(today, 7)); // "aaj somvaar" is one day, not today and next Monday
  return days;
};
/** "Do" alone isn't one: "mark kar do", "do ghante". "Do din mein", "5 tareekh" and "weekend" also give a day, and only the model works out which. */
const OTHER_DAY = /\p{N}|\b(ek|do|teen|ch?aar|paanch|panch|chhe|saat|aath|nau|das|gyarah|barah|pandrah|bees)[\s-]+((ek|do|teen|ch?aar|paanch|panch|chhe|saat|aath|nau|das|gyarah|barah|pandrah|bees)[\s-]+)?dino?\b|\b(narso|weekend|hafte?|week|mahine|tareekh|tarikh)\b|हफ़?्ते|तारीख|दिन में|नरसों/iu;
const MADE = /\b(laga|bana|fit|poora|pura|khatam|theek kar|ready|tai?yaa?r|ho ja)\w*/iu;
const AGREED = /(?<![\p{L}\p{M}])(haan|han|ji|theek|thik|ok|okay|pakka|bilkul|done|yes|us din|tab tak|ho ja(ye|e|y)ga|(kar|de|bana|laga) (du|doo|de)n?g[aei]|हाँ|हां|जी|ठीक|पक्का|बिल्कुल|हो जाएगा|उस दिन)(?![\p{L}\p{M}])/iu;
const NOT_AGREED = /(?<![\p{L}\p{M}])(nahi|nahin|na|shayad|dekh\w*|batau\w*|bata d\w*|koshish|नहीं|शायद|देख\S*)(?![\p{L}\p{M}])/iu;
/** "Kal aa sakta hai" is a maybe. "Kal kar sakta hoon" is somebody saying they can. */
const MAYBE = /(?<![\p{L}\p{M}])(shayad|maybe|ho sakt[aei]|sakt[ai] hai|koshish|agar|शायद|हो सकत[ाेी]|सकत[ाी] है|कोशिश|अगर)(?![\p{L}\p{M}])/iu;
/** "Parts kal aayenge" says when the parts come, not when the work is done. */
const ARRIVES = /(?<![\p{L}\p{M}])(parts?|maal|material|saama?an|pur[jz]a|kapda|delivery|supplier|dukan)(?![\p{L}\p{M}])[^,.!?।]*?(?<![\p{L}\p{M}])(aa|aay\w*|mil\w*|pahun\w*|laa?y?eg[aei])(?![\p{L}\p{M}])/iu;

const sentences = (text: string) => text.match(/[^.?!।]+[.?!।]*/gu) ?? [];
/** One open question for a firm day. If that was asked already, it lets them go. */
function firmDay(turns: Turn[], mayAsk = true): string {
  const hindi = /[ऀ-ॿ]/.test(turns.findLast((t) => t.who === "contact")?.text ?? "");
  const ask = hindi ? "तो काम पक्का किस दिन तक हो जाएगा?" : "Toh kaam pakka kis din tak ho jayega?";
  if (mayAsk && !turns.some((t) => t.who === "agent" && (t.text === ask || WHICH_ONE.test(t.text)))) return ask;
  return hindi ? "ठीक है, तो अभी कोई दिन पक्का नहीं। धन्यवाद।" : "Theek hai, toh abhi koi din pakka nahi. Dhanyavaad.";
}

/**
 * It asked "Toh mangalvaar tak ho jayega?", heard "main busy hoon", and hung up with "Theek hai, mangalvaar tak ho jayega".
 * So a day it states must be one they gave for the work, or one they said yes to. Asking about a day is fine.
 * After "shayad kal" or "kal bataunga" it asks once for a firm day.
 */
export function withoutMadeUpDay(reply: string, turns: Turn[], variables: Record<string, string>): string | null {
  const { today } = variables;
  const stated = sentences(reply).filter((s) => !s.includes("?")).join(" ");
  const claims = datesIn(stated, today);
  if (claims.size === 0) return null;
  const theirs = datesIn(variables.promise_history ?? "", today); // what they said on an earlier call
  // "Theek hai, parts kal aa jayenge" only says back what they said.
  const sameNews = (text: string) => onlyBefore(stated) && onlyBefore(text) && !NOT_AGREED.test(text);
  let named = false;
  for (const [i, { who, text }] of turns.entries()) {
    if (who !== "contact") continue;
    const all = datesIn(text, today);
    named ||= all.size > 0 || OTHER_DAY.test(text);
    const open = MAYBE.test(text) || eitherDay(text);
    if (OTHER_DAY.test(text) && !open && !onlyBefore(text)) return null;
    const onlyArrives = ARRIVES.test(text) && !ARRIVES.test(stated) && !MADE.test(text);
    if (!open && !onlyArrives) for (const d of sameNews(text) ? all : datesIn(aboutTheWork(text), today)) theirs.add(d);
    if (AGREED.test(text) && !NOT_AGREED.test(text)) for (const d of datesIn(turns[i - 1]?.text ?? "", today)) theirs.add(d);
  }
  if ([...claims].every((d) => theirs.has(d))) return null;
  return firmDay(turns, named);
}

/** "Toh kaun sa din?" is open, and "mangalvaar ke baad?" is about a later day, so neither offers the day it names. */
const OPEN = /(?<![\p{L}\p{M}])(kis\w*|kaun\w*|kab|kyu\w*|kaise|ke baad|किस\S*|कौन\S*|कब|क्यों|कैसे|के बाद)(?![\p{L}\p{M}])/iu;
const offered = (text: string, today: string) => datesIn(sentences(text).filter((s) => s.includes("?") && !OPEN.test(s) && !OFFER.test(s)).join(" "), today);

/**
 * "Mangalvaar ka koi chance nahi", they said, and two questions later it asked about Tuesday again.
 * A day they turned down, or were already asked about, comes up again only if they bring it up.
 */
export function withoutAskingAgain(reply: string, turns: Turn[], { today }: Record<string, string>): string | null {
  const asks = offered(reply, today);
  if (asks.size === 0) return null;
  const closed = new Set<string>();
  for (const [i, { who, text }] of turns.entries()) {
    if (who === "agent") { for (const d of offered(text, today)) closed.add(d); continue; }
    for (const d of datesIn(aboutTheWork(text), today)) closed.delete(d);
    if (AGREED.test(text) && !NOT_AGREED.test(text)) for (const d of datesIn(turns[i - 1]?.text ?? "", today)) closed.delete(d);
    for (const d of datesIn(ruledOut(text), today)) closed.add(d);
  }
  return [...asks].every((d) => closed.has(d)) ? firmDay(turns) : null;
}

/** Anything but Hindi is in `variables.language`, because Hindi is what the script was written and tested in. */
const otherLanguage = (v: Record<string, string>) => (v.language && v.language !== "hi-IN" ? v.language as Exclude<Lang, "hi-IN"> : null);
const names = (v: Record<string, string>) => ({ name: v.customer_name, task: v.task });

const languageNote = (lang: Exclude<Lang, "hi-IN">) => `

# Language
Speak only simple, everyday ${LANGUAGES[lang].name}, in its own letters. The lines above are in Hinglish: say the same thing in ${LANGUAGES[lang].name}. Say names of weekdays in ${LANGUAGES[lang].name}. If they ask you not to call again, agree at once and end the call.`;

export function openingLine(variables: Record<string, string>): string {
  const lang = otherLanguage(variables);
  return lang ? callLine(lang, "greeting", names(variables)) : fill(GREETING, forAgent(variables));
}

/** The text version of the call. Same script and variables as the voice agent. */
export async function nextReply(variables: Record<string, string>, turns: Turn[],
  options: { game?: boolean } = {}): Promise<{ reply: string; ended: boolean }> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is missing. See .env.example.");
  const lang = otherLanguage(variables);
  // The reminder question is only checked in Hindi, so we don't offer one in other languages.
  const agent = { ...forAgent(variables), ...(lang && { offer_reminder: "no" }) };
  const system = fill(INSTRUCTIONS, agent) + TYPING_NOTE + (options.game ? GAME_NOTE : "") + (lang ? languageNote(lang) : "");
  const res = await fetch("https://api.sarvam.ai/v2/chat/completions", {
    method: "POST",
    headers: { "api-subscription-key": key, "content-type": "application/json" },
    body: JSON.stringify({
      model: "sarvam-105b-conversations",
      temperature: 0.2,
      max_tokens: 300,
      messages: [
        { role: "system", content: system },
        ...turns.map((t) => ({ role: t.who === "agent" ? "assistant" : "user", content: t.text })),
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`Sarvam chat returned ${res.status}`);
  const text = Reply.parse(await res.json()).choices[0].message.content;
  const said = text.replaceAll(/\[end\]/gi, "").trim();
  const which = lang ? null : askWhichOne(said, turns);
  if (which) return { reply: which, ended: false };
  const reply = lang ? said : rightWeekday(said, variables.today);
  const kept = withoutOddReminder(reply, variables);
  // This comes last: taking the reminder out turned "Kal ho jayega, theek hai?" into a statement that nobody had checked.
  const honest = lang ? null : withoutMadeUpDay(kept ?? reply, turns, variables) ?? withoutAskingAgain(kept ?? reply, turns, variables);
  if (honest) return { reply: honest, ended: !honest.endsWith("?") };
  if (kept) return { reply: kept, ended: true };
  // A question needs an answer, so it can't be the last message.
  return { reply: reply || "Dhanyavaad.", ended: /\[end\]/i.test(text) && !reply.endsWith("?") };
}

const FAKE = ["Kab tak ho jayega?", "Theek hai. Kya main ek din pehle aapko yaad dila doon?"];
const GAME_FAKE = [
  "Arre waah, achha bahana hai! Pakka din kaunsa hai?",
  "Ek last chance: kaunsa din likh doon?",
];

/** Used when SARVAM_FAKE is on. Always the same lines, and spends nothing. */
export function fakeReply(turns: Turn[], options: { game?: boolean; variables?: Record<string, string> } = {}): { reply: string; ended: boolean } {
  const lang = otherLanguage(options.variables ?? {});
  if (lang) {
    const first = turns.filter((t) => t.who === "contact").length === 1;
    return { reply: callLine(lang, first ? "when" : "thanks", names(options.variables!)), ended: !first };
  }
  const pool = options.game ? GAME_FAKE : FAKE;
  const line = pool[turns.filter((t) => t.who === "contact").length - 1];
  return line ? { reply: line, ended: false } : { reply: "Theek hai. Dhanyavaad.", ended: true };
}
