/** Half a second of a quiet note, as a WAV. It stands in for speech in sample mode, so nobody mistakes it for a real voice. */
export function encode(rate = 8000, seconds = 0.5): Uint8Array<ArrayBuffer> {
  const n = Math.round(rate * seconds);
  const v = new DataView(new ArrayBuffer(44 + n * 2));
  const tag = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); tag(8, "WAVEfmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); tag(36, "data"); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin((i / rate) * 2 * Math.PI * 440) * 4000 * (1 - i / n), true);
  return new Uint8Array(v.buffer as ArrayBuffer);
}
