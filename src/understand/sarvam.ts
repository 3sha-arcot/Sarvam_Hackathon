import "server-only";
import { z } from "zod";
import { BASE, modelKey, send } from "./provider.ts";

/** Sends one request to Sarvam's model APIs, and tries once more if they're busy. */
export async function sarvam(path: string, body: object | FormData, timeoutMs = 20_000): Promise<unknown> {
  if (!process.env.SARVAM_API_KEY) throw new Error("SARVAM_API_KEY is missing. See .env.example.");
  return (await send(path, `${BASE}${path}`, { headers: modelKey(), body, timeoutMs })).json();
}

const Chat = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })).min(1),
});

/** Asks sarvam-105b to fill in a form. Tries once more if the answer doesn't fit it. */
export async function askJson<T>(form: z.ZodType<T>, system: string, user: string, maxTokens = 800): Promise<T> {
  const body = {
    model: "sarvam-105b",
    reasoning_effort: null, // it thinks by default, which is slower and uses up max_tokens
    temperature: 0,
    max_tokens: maxTokens,
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
    response_format: {
      type: "json_schema",
      json_schema: { name: "answer", strict: true, schema: z.toJSONSchema(form) },
    },
  };
  for (let attempt = 1; ; attempt++) {
    // At 0 the same question gets the same bad answer, so the second try has a little freedom.
    const text = Chat.parse(await sarvam("/v2/chat/completions", { ...body, temperature: attempt === 1 ? 0 : 0.3 })).choices[0].message.content;
    try {
      return form.parse(JSON.parse(text ?? ""));
    } catch {
      if (attempt === 2) throw new Error("sarvam-105b didn't fill in the form.");
    }
  }
}

/** Empty text becomes null. The model sometimes writes "null", "-" or "..." instead of leaving a field empty. */
export function blank(s: string | null): string | null {
  const text = s?.trim() ?? "";
  return !/[\p{L}\p{N}]/u.test(text) || /^(null|none|n\/a)$/i.test(text) ? null : text;
}

/** A field that must have real words in it. A form that leaves it empty is asked for again. */
export const filled = z.string().trim().min(1).max(80).refine((s) => blank(s) !== null);
