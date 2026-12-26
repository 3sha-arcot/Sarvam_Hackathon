import { beforeEach, expect, test, vi } from "vitest";
import { connect, type CallEvents } from "./connect";

// The voice SDK, without a network: each test decides how far the call gets.
const agent = vi.hoisted(() => ({
  made: vi.fn(), start: vi.fn(), stop: vi.fn(), waitForConnect: vi.fn(),
  waitForDisconnect: () => new Promise<void>(() => {}), getInteractionId: () => "id",
}));
vi.mock("@sarvam/voice-agents-sdk/browser", () => ({
  ConversationAgent: class { constructor() { agent.made(); return agent; } },
  BrowserAudioInterface: class {},
  InteractionType: { CALL: "call" },
  AgentState: { LISTENING: "listening" },
}));

const events: CallEvents = { onState: () => {}, onTurn: () => {}, onEnd: () => {} };
const microphone = { getTracks: () => [{ stop: () => {} }] };
const getUserMedia = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
  getUserMedia.mockResolvedValue(microphone);
  agent.start.mockResolvedValue(undefined);
  agent.stop.mockResolvedValue(undefined);
  agent.waitForConnect.mockResolvedValue(true);
});

const dial = (cancel: AbortSignal) => connect("c1", { today: "2026-12-30" }, events, cancel);
/** Waits until the code has got as far as calling this. */
const reaches = (fn: ReturnType<typeof vi.fn>) => vi.waitFor(() => expect(fn).toHaveBeenCalled());

test("choosing to type while the microphone prompt is open means no call is ever made", async () => {
  let allow = (_: unknown) => {};
  getUserMedia.mockReturnValue(new Promise((done) => { allow = done; }));
  const cancel = new AbortController();
  const dialing = dial(cancel.signal);
  cancel.abort();
  allow(microphone); // they press Allow afterwards
  await expect(dialing).rejects.toThrow();
  expect(agent.made).not.toHaveBeenCalled();
});

test("choosing to type while the server is slow to answer closes the call", async () => {
  let answer = () => {};
  agent.start.mockReturnValue(new Promise<void>((done) => { answer = done; }));
  const cancel = new AbortController();
  const dialing = dial(cancel.signal);
  await reaches(agent.start);
  cancel.abort();
  answer();
  await expect(dialing).rejects.toThrow();
  expect(agent.stop).toHaveBeenCalled();
});

test("choosing to type while the line is connecting closes it at once", async () => {
  let up = (_: boolean) => {};
  agent.waitForConnect.mockReturnValue(new Promise((done) => { up = done; }));
  const cancel = new AbortController();
  const dialing = dial(cancel.signal);
  await reaches(agent.waitForConnect);
  cancel.abort();
  expect(agent.stop).toHaveBeenCalled(); // without waiting for the line
  up(true);
  await expect(dialing).rejects.toThrow();
});

test("a call nobody gave up on connects and stays open", async () => {
  const cancel = new AbortController();
  const call = await dial(cancel.signal);
  cancel.abort(); // too late to mean anything: the call screen hangs up with hangUp()
  expect(agent.stop).not.toHaveBeenCalled();
  expect(call.hangUp).toBeTypeOf("function");
});
