import "server-only";
import type { Turn } from "@/contracts/types";
import type { Lang } from "@/contracts/extras";
import { asksToStop, callLine } from "@/core/call-words";
import { capability, normalizeLocale, toLang } from "@/core/languages";
import { paid, type Visitor } from "@/db/usage";
import { translated } from "@/db/handover";
import { ProviderError } from "@/understand/provider";
import { fakeReply, nextReply } from "./text-agent";
import { isLive } from "./sarvam";

async function convert(who: Visitor, text: string, from: Lang, to: Lang) {
  const result = await translated(who, text, from, to);
  if (result.sample || result.warnings.length || !result.text.trim()) throw new ProviderError("malformed", "translate");
  return result.text;
}

/** Only transient copies go to the English chat. The call always saves the original turns. */
export async function chat(who: Visitor, variables: Record<string, string>, turns: Turn[], game: boolean) {
  const lang = toLang(variables.language ?? "hi-IN");
  if (!lang) throw new ProviderError("bad_request", "chat");
  const thanks = () => ({ ended: true, reply: lang === "hi-IN" ? "Theek hai, dhanyavaad."
    : callLine(lang, "thanks", { name: variables.customer_name, task: variables.task }) });
  if (turns.some((t) => t.who === "contact" && asksToStop(t.text))) return thanks();
  if (!isLive()) return fakeReply(turns, { game, variables });
  const id = normalizeLocale(lang)!;
  if (capability(id, "llmDirect").documented) return nextReply(variables, turns, { game });

  // Limit the extra translation work to the last question and answer. /finish checks the full history.
  const context: Turn[] = [];
  for (const turn of turns.slice(-2)) {
    const text = await convert(who, turn.text, lang, "en-IN");
    if (turn.who === "contact" && asksToStop(text)) return thanks();
    context.push({ who: turn.who, text });
  }
  const english = await paid(who, "read", 1, () =>
    nextReply({ ...variables, language: "en-IN" }, context, { game }));
  const reply = await convert(who, english.reply, "en-IN", lang);
  if (reply.length > 2000) throw new ProviderError("malformed", "chat");
  return { reply, ended: english.ended };
}
