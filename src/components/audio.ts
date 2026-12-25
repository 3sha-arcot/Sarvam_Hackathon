// Records and converts sound in the browser. Our server can only cut WAV into pieces,
// so everything becomes 16 kHz WAV here.

const RATE = 16_000;
export const MAX_SECONDS = 120; // about 3.8 MB, and the server accepts 4 MB

export async function toWav(sound: Blob): Promise<Blob> {
  const context = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(await sound.arrayBuffer());
  } finally {
    void context.close();
  }
  if (decoded.duration > MAX_SECONDS) throw new Error("That recording is too long. Please keep it under 2 minutes.");
  const mix = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * RATE)), RATE);
  const source = mix.createBufferSource();
  source.buffer = decoded;
  source.connect(mix.destination);
  source.start();
  return encodeWav((await mix.startRendering()).getChannelData(0));
}

export function encodeWav(samples: Float32Array): Blob {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const tag = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); tag(8, "WAVE");
  tag(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  tag(36, "data"); v.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true));
  return new Blob([v.buffer as ArrayBuffer], { type: "audio/wav" });
}

/** Starts recording. Call the result to stop and get the sound. */
export async function record(): Promise<() => Promise<Blob>> {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(mic);
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => parts.push(e.data);
  const stopped = new Promise<void>((done) => { recorder.onstop = () => done(); });
  recorder.start();
  return async () => {
    if (recorder.state !== "inactive") recorder.stop();
    await stopped;
    mic.getTracks().forEach((t) => t.stop());
    return new Blob(parts, { type: recorder.mimeType });
  };
}
