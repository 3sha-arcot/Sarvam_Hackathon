import type { ServerTranscriptMsg } from "@sarvam/voice-agents-sdk/browser";
import type { Turn } from "@/contracts/types";
import { withNone } from "./script";
import { speakingMeter } from "./speaking";

export type CallState = "listening" | "speaking";

export interface CallEvents {
  onState: (state: CallState) => void;
  onTurn: (turn: Turn) => void;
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
 */
export async function connect(callId: string, variables: Record<string, string>,
  events: CallEvents): Promise<Call> {
  // Ask for the microphone first. The SDK asks only after the paid call has started.
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  mic.getTracks().forEach((t) => t.stop());

  const sdk = await import("@sarvam/voice-agents-sdk/browser");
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
      agent_variables: withNone(variables),
    },
    audioLevelCallback: (level) => {
      if (level.direction === "output") meter.heard(level.rms, performance.now());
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

  try {
    await agent.start();
    if (!(await agent.waitForConnect(10))) throw new Error("The call couldn't connect.");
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
