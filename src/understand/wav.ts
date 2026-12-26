// Just enough WAV to cut a long recording into pieces that Saaras accepts.

export interface Sound { rate: number; samples: Int16Array }

/**
 * Reads 16-bit WAV. Returns null for anything else.
 * Only the left channel is kept: in a recorded call the agent is on the right, and
 * Saaras would mix the two and give us the agent's words as the contact's.
 */
export function readWav(file: ArrayBuffer): Sound | null {
  const v = new DataView(file);
  const tag = (at: number) => String.fromCharCode(...new Uint8Array(file, at, 4));
  if (file.byteLength < 44 || tag(0) !== "RIFF" || tag(8) !== "WAVE") return null;
  let channels = 0, rate = 0;
  for (let at = 12; at + 8 <= file.byteLength;) {
    const [name, size] = [tag(at), v.getUint32(at + 4, true)];
    const body = at + 8;
    if (name === "fmt ") {
      if (size < 16 || body + 16 > file.byteLength) return null;
      const [format, bits] = [v.getUint16(body, true), v.getUint16(body + 14, true)];
      if ((format !== 1 && format !== 0xfffe) || bits !== 16) return null;
      channels = v.getUint16(body + 2, true);
      rate = v.getUint32(body + 4, true);
    }
    if (name === "data") {
      if (!channels || !rate) return null;
      const bytes = Math.min(size, file.byteLength - body); // a streamed WAV can claim any size
      const samples = new Int16Array(Math.floor(bytes / (2 * channels)));
      for (let i = 0; i < samples.length; i++) samples[i] = v.getInt16(body + i * 2 * channels, true);
      return { rate, samples };
    }
    at = body + size + (size % 2);
  }
  return null;
}

export function writeWav({ rate, samples }: Sound): Blob {
  const head = new DataView(new ArrayBuffer(44));
  const tag = (at: number, s: string) => [...s].forEach((c, i) => head.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF"); head.setUint32(4, 36 + samples.byteLength, true); tag(8, "WAVE");
  tag(12, "fmt "); head.setUint32(16, 16, true); head.setUint16(20, 1, true); head.setUint16(22, 1, true);
  head.setUint32(24, rate, true); head.setUint32(28, rate * 2, true);
  head.setUint16(32, 2, true); head.setUint16(34, 16, true);
  tag(36, "data"); head.setUint32(40, samples.byteLength, true);
  return new Blob([head.buffer, new Int16Array(samples)], { type: "audio/wav" });
}

/** Where to cut, in samples. Each piece is at most `maxSeconds`, and each cut is in the quietest moment available. */
export function cutAtPauses({ rate, samples }: Sound, maxSeconds: number): [number, number][] {
  const max = Math.floor(maxSeconds * rate);
  const pause = Math.floor(rate * 0.3);
  const step = Math.floor(rate * 0.02);
  const pieces: [number, number][] = [];
  let start = 0;
  while (samples.length - start > max) {
    let best = start + max, quietest = Infinity;
    // Look in the second half, so we don't make lots of tiny pieces.
    for (let at = start + Math.floor(max / 2); at + pause <= start + max; at += step) {
      let loudness = 0;
      for (let i = at; i < at + pause; i += 4) loudness += Math.abs(samples[i]);
      if (loudness < quietest) [quietest, best] = [loudness, at + Math.floor(pause / 2)];
    }
    pieces.push([start, best]);
    start = best;
  }
  return [...pieces, [start, samples.length]];
}
