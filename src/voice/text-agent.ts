import "server-only";
import { z } from "zod";
import type { Lang } from "@/contracts/extras";
import type { Turn } from "@/contracts/types";
import { callLine } from "@/core/call-words";
import { LANGUAGES } from "@/core/languages";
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
  const reply = text.replaceAll(/\[end\]/gi, "").trim();
  const kept = withoutOddReminder(reply, variables);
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
