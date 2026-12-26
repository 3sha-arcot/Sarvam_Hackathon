import "server-only";
import { createHmac } from "node:crypto";
import type { Lang } from "@/contracts/extras";
import type { Action, CallStart, CallType, Task } from "@/contracts/types";
import { lastWords, toAppState, type Snapshot } from "@/core/changes";
import { LANGUAGES } from "@/core/languages";
import { MAX_CALLS } from "@/core/planner";
import { canSpeak } from "@/voice/sarvam";
import { openingLine } from "@/voice/text-agent";
import { indianMidnight } from "./clock";
import { UserError } from "./errors";
import { CUSTOMER } from "./seed";
import { findTask, getSnapshot } from "./state";
import { contactLang, pinLanguage } from "./preferences";
import { hasExtras, store } from "./store";

/** A voice call can last 2 minutes, so we set aside 2 until we know how long it really was. */
export const RESERVED_MINUTES = 2;

const NOT_NOW: Record<Exclude<Action, "call_them" | "remind_them">, string> = {
  nothing: "This task is closed, so there's nobody to call.",
  wait: "It isn't time to call them yet.",
  wait_for_blocker: "They're waiting for someone else, so calling them won't help.",
  ask_you_for_input: "This one is waiting for you, not for them.",
  ask_you_if_done: "First tell us whether this got done.",
  hand_back: `We've done what we can here (at most ${MAX_CALLS} calls). This one is back with you.`,
};

/** The agent's variables. All strings, and "" when there is nothing to say. */
export function callVariables(s: Snapshot, task: Task, type: CallType, lang: Lang = "hi-IN"): Record<string, string> {
  return {
    ...(lang !== "hi-IN" && { language: lang }), // Hindi is the script's own language, so it isn't mentioned
    customer_name: s.kind !== "own" ? CUSTOMER : lang === "hi-IN" ? "aapke customer" : lang === "en-IN" ? "your customer" : "customer", task: task.title, call_type: type, today: s.today,
    promise_history: lastWords(s, task.id), customer_answer: task.answer ?? "",
  };
}

/** Why a call is typed when it could have been spoken. Without this, a used-up limit looks like something broke. */
const VOICE_SPENT = {
  visitor: "You've used your voice minutes for today, so please type. It works the same way, and voice is back at midnight.",
  address: "This internet connection has used its voice minutes for today, so please type. It works the same way, and voice is back at midnight.",
  all: "Everyone's voice minutes for today are used up, so please type. It works the same way, and voice is back at midnight.",
};

function minutesAllowed(value: string | undefined, fallback = 0): number {
  const n = Number(value ?? fallback);
  return Number.isFinite(n) ? n : 0; // a typo must never mean "no limit"
}

export const hashIp = (ip: string) =>
  createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY ?? "local").update(ip).digest("hex");

/** Books one call. Only calls the planner asked for get through, and each one is counted. A `typed` one uses no voice minutes. */
export async function reserveCall(sessionId: string, taskId: string, ip: string, { typed = false } = {}): Promise<CallStart> {
  const s = await getSnapshot(sessionId);
  const task = findTask(s, taskId);
  const action = toAppState(s).plan[taskId];
  if (action !== "call_them" && action !== "remind_them") throw new UserError(409, NOT_NOW[action]);
  if (s.contacts.some((c) => c.id === task.contactId && c.doNotCall)) {
    throw new UserError(409, "They asked us not to call again."); // their tasks are stopped too, so this is a backstop
  }

  const spokenBefore = task.calls > 0 || s.promises.some((p) => p.taskId === taskId);
  const type: CallType = action === "remind_them" ? "reminder" : spokenBefore ? "follow_up" : "first";

  const callId = crypto.randomUUID();
  const lang = await contactLang(sessionId, task.contactId);
  let mode: CallStart["mode"] = !typed && process.env.SARVAM_FAKE === "0" && canSpeak(lang) ? "voice" : "text";
  let spent: keyof typeof VOICE_SPENT | null = null;
  // Missing addresses share a bucket, so omitting a header never skips the IP limit.
  const ipHash = hashIp(ip || "unknown");
  await store().addCall({
    id: callId, sessionId, taskId, mode, type, ipHash,
    minutes: mode === "voice" ? RESERVED_MINUTES : 0,
  });
  // Counting after we reserve means two calls at once can't both slip under the cap.
  if (mode === "voice") {
    const since = indianMidnight();
    const [all, visitor, address] = await Promise.all([
      store().minutesSince(since),
      store().minutesSince(since, { sessionId }),
      store().minutesSince(since, { ipHash }),
    ]);
    spent = all > minutesAllowed(process.env.DAILY_CALL_MINUTES) ? "all"
      : visitor > minutesAllowed(process.env.DAILY_SESSION_MINUTES, 6) ? "visitor"
      : address > minutesAllowed(process.env.DAILY_IP_MINUTES, 20) ? "address" : null; // people in one office share an address
    if (spent) {
      mode = "text";
      await store().setCall(callId, { mode, minutes: 0 });
    }
  }
  try {
    await pinLanguage(sessionId, callId, lang);
  } catch (err) {
    await store().deleteCall(callId);
    throw err;
  }
  if (!(await store().countCall(taskId, task.calls, s.today))) {
    await store().deleteCall(callId);
    throw new UserError(409, "They've already been called today.");
  }
  const variables = callVariables(s, task, type, lang);
  return {
    callId, mode, type, variables, recordingAvailable: hasExtras(),
    ...(lang !== "hi-IN" && { language: lang, greeting: openingLine(variables) }),
    ...(spent && { note: VOICE_SPENT[spent] }),
    ...(!typed && !canSpeak(lang) && { note: `Our voice agent doesn't speak ${LANGUAGES[lang].name} yet, so this one is typed.` }),
  };
}
