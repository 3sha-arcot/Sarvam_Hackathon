/**
 * Works out whether the agent is talking from how loud it is.
 * The SDK's own "speaking" state often gets stuck: after each sentence the server
 * keeps sending silence, and that cancels the SDK's change to "listening".
 */
export function speakingMeter(gapMs = 600, loudness = 0.01) {
  let lastLoud = -Infinity;
  return {
    heard(rms: number, now: number) { if (rms > loudness) lastLoud = now; },
    interrupted() { lastLoud = -Infinity; },
    isSpeaking: (now: number) => now - lastLoud < gapMs,
  };
}
