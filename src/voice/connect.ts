import type { ServerTranscriptMsg } from "@sarvam/voice-agents-sdk/browser";
import type { Turn } from "@/contracts/types";
import { forAgent } from "./script";
import { speakingMeter } from "./speaking";

export type CallState = "listening" | "speaking";

export interface CallEvents {
  onState: (state: CallState) => void;
  onTurn: (turn: Turn) => void;
  /** How loud each side really is, as the SDK measures it. Only for showing it. */
  onLevel?: (who: Turn["who"], rms: number) => void;
  /** Runs once, however the call ends. */
  onEnd: (end: CallEnd) => void;
}

export interface CallEnd {
  interactionId: string | null;
  dropped: boolean; // the connection was lost, so nobody said goodbye
}

export interface Call { hangUp: () => void }

/**
 * Starts a voice call. Call it from a click, or the browser may block the sound.
 * Throws a NotAllowedError if the microphone is blocked.
 * Abort `cancel` to give up while it is still connecting. It throws, and no call goes on.
 */
export async function connect(callId: string, variables: Record<string, string>,
  events: CallEvents, cancel?: AbortSignal): Promise<Call> {
  // Ask for the microphone first. The SDK asks only after the paid call has started.
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  mic.getTracks().forEach((t) => t.stop());

  const sdk = await import("@sarvam/voice-agents-sdk/browser");
  cancel?.throwIfAborted(); // they chose to type while the browser was still asking
  const meter = speakingMeter();
  let last: CallState | null = null;
  let connected = false;
  let over = false;
  const report = () => {
    const now: CallState = meter.isSpeaking(performance.now()) ? "speaking" : "listening";
    if (connected && now !== last) events.onState((last = now));
  };
  const timer = setInterval(report, 100);

  const agent = new sdk.ConversationAgent({
    apiKey: "", // the key stays on our server
    baseUrl: `/api/sarvam/${callId}/`,
    audioInterface: new sdk.BrowserAudioInterface(),
    config: {
      org_id: "_", workspace_id: "_", app_id: "_", // our server fills these in
      user_identifier: callId,
      user_identifier_type: "custom",
      interaction_type: sdk.InteractionType.CALL,
      input_sample_rate: 16000,
      output_sample_rate: 16000,
      agent_variables: forAgent(variables),
    },
    audioLevelCallback: (level) => {
      if (level.direction === "output") meter.heard(level.rms, performance.now());
      if (!over) events.onLevel?.(level.direction === "output" ? "agent" : "contact", level.rms);
    },
    stateCallback: (state) => { if (state === sdk.AgentState.LISTENING) meter.interrupted(); },
    transcriptCallback: async (m: ServerTranscriptMsg) => {
      const text = m.content.trim();
      if (text && !over) events.onTurn({ who: m.role === "user" ? "contact" : "agent", text });
    },
    endCallback: async () => finish(false),
  });

  async function finish(dropped: boolean) {
    if (over || !connected) return;
    over = true;
    clearInterval(timer);
    const interactionId = agent.getInteractionId() ?? null;
    // Let the last words play. The SDK never turns the microphone off by itself.
    for (let i = 0; i < 30 && !dropped && meter.isSpeaking(performance.now()); i++) {
      await new Promise((r) => setTimeout(r, 100));
    }
    await agent.stop().catch(() => {});
    events.onEnd({ interactionId, dropped });
  }

  const quit = () => void agent.stop().catch(() => {});
  try {
    await agent.start(); // asks our server for the call's address, with no time limit of its own
    cancel?.throwIfAborted();
    cancel?.addEventListener("abort", quit, { once: true });
    const up = await agent.waitForConnect(10);
    cancel?.removeEventListener("abort", quit);
    cancel?.throwIfAborted();
    if (!up) throw new Error("The call couldn't connect.");
  } catch (err) {
    over = true;
    clearInterval(timer);
    await agent.stop().catch(() => {});
    throw err;
  }
  connected = true;
  void agent.waitForDisconnect().then(() => finish(true)); // does nothing after a normal end
  return { hangUp: () => { meter.interrupted(); void finish(false); } };
}
