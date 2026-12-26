import "server-only";
import { z } from "zod";
import { ask, ProviderError, send } from "./provider.ts";

// Sarvam Managed Agents: an agent that Sarvam hosts. It isn't Indus Cowork, and we never say it is.
const BASE = "https://chat.sarvamclaw.sarvam.ai";

export const teammateReady = () => Boolean(process.env.SARVAM_AGENT_KEY && process.env.SARVAM_TEAMMATE_ID);

export function agentHeaders(): Record<string, string> {
  const key = process.env.SARVAM_AGENT_KEY;
  if (!key) throw new ProviderError("off", "teammate");
  return { Authorization: `Bearer ${key}`, "X-Panja-Origin": "managed_agents" };
}
export const agentApi = <T>(path: string, form: z.ZodType<T>, body?: object, extra: Record<string, string> = {}) =>
  ask("teammate", `${BASE}${path}`, form, {
    method: body ? "POST" : "GET", headers: { ...agentHeaders(), ...extra }, body, timeoutMs: 30_000,
  });

const teammate = () => {
  const id = process.env.SARVAM_TEAMMATE_ID;
  if (!id) throw new ProviderError("off", "teammate");
  return id;
};

/** A new conversation for every run, so nothing from one board can reach another. */
export const openTalk = async () => (await agentApi("/v1/conversations", z.object({ id: z.string().min(1) }), { agentId: teammate() })).id;

const Turn = z.object({ responseId: z.string().min(1) });
export const askTeammate = async (talk: string, text: string) => (await agentApi("/v1/responses", Turn, {
  id: talk, agentId: teammate(), stream: false,
  message: { id: crypto.randomUUID(), role: "user", parts: [{ type: "text", text }] },
})).responseId;

const at = (talk: string, rest = "") => `/v1/conversations/${encodeURIComponent(talk)}${rest}`;
const ToolCall = z.object({
  type: z.string().optional(), requestId: z.string(), toolCallId: z.string(), name: z.string(), arguments: z.unknown(),
});
export type ToolCall = z.infer<typeof ToolCall>;

export async function turnStatus(talk: string, turn: string): Promise<{ status: string; calls: ToolCall[] }> {
  const s = await agentApi(at(talk, `/responses/${encodeURIComponent(turn)}/status`),
    z.object({ status: z.string(), requiredActions: z.array(z.unknown()).nullish() }));
  const listed = s.status !== "requires_action" || s.requiredActions?.length ? s.requiredActions
    : (await agentApi(at(talk), z.object({ requiredActions: z.array(z.unknown()).nullish() }))).requiredActions;
  return { status: s.status, calls: (listed ?? []).map((c) => ToolCall.safeParse(c)).flatMap((c) => (c.success ? [c.data] : [])) };
}

/** Sends back what our functions said. The same request ID twice counts once. */
export async function giveResults(talk: string, requestId: string, results: { toolCallId: string; output: string; isError: boolean }[]) {
  const got = await agentApi(at(talk, "/tool-results"), z.object({ responseId: z.string().nullish() }),
    { requestId, results, stream: false }, { "Idempotency-Key": requestId });
  return got.responseId ?? null;
}

/** Notes for you to read. A long one is cut, because throwing away the whole plan for it helps nobody. */
const Note = z.string().transform((t) => (t.length > 300 ? `${t.slice(0, 299).trimEnd()}…` : t));

/** What it may send back. Everything in here is only a suggestion until our code has checked it. */
export const Plan = z.object({
  asOf: z.string(),
  topActions: z.array(z.object({
    taskRef: z.string(), action: z.string().max(60), reason: Note, evidenceRefs: z.array(z.string()).max(8),
  })).max(5),
  drafts: z.array(z.object({
    taskRef: z.string(), kind: z.enum(["answer", "handover", "follow_up"]), text: z.string().min(1).max(600),
    evidenceRefs: z.array(z.string()).max(8),
  })).max(5),
  questions: z.array(Note).max(5),
  limitations: z.array(Note).max(5),
});
export type Plan = z.infer<typeof Plan>;

export async function readPlan(talk: string, turn: string): Promise<Plan> {
  const got = await agentApi(at(talk, `/responses/${encodeURIComponent(turn)}`), z.object({ structuredOutput: z.unknown() }));
  const plan = Plan.safeParse(got.structuredOutput);
  if (!plan.success) throw new ProviderError("malformed", "teammate");
  return plan.data;
}

/** Removes the conversation, so a board's details don't stay at Sarvam longer than they must. It's fine if it's gone. */
export const closeTalk = (talk: string) =>
  send("teammate", `${BASE}${at(talk)}`, { method: "DELETE", headers: agentHeaders(), retries: 0 }).then(() => true, () => false);
