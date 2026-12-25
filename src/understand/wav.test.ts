import { expect, test } from "vitest";
import { cutAtPauses, readWav, writeWav } from "./wav";

const RATE = 1000;
/** Loud everywhere, except for the pauses given in seconds. */
const speech = (seconds: number, pauses: [number, number][] = []) =>
  Int16Array.from({ length: seconds * RATE }, (_, i) =>
    pauses.some(([a, b]) => i >= a * RATE && i < b * RATE) ? 0 : i % 2 ? 9000 : -9000);

/** Two channels, with an extra chunk before the sound, as some recorders write. */
function stereo(left: Int16Array, right: Int16Array, claimed?: number): ArrayBuffer {
  const data = left.length * 4;
  const v = new DataView(new ArrayBuffer(54 + data));
  const tag = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  tag(0, "RIFF"); tag(8, "WAVE"); tag(12, "fmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, RATE, true); v.setUint16(34, 16, true);
  tag(36, "LIST"); v.setUint32(40, 1, true); // odd size, so one byte of padding follows
  tag(46, "data"); v.setUint32(50, claimed ?? data, true);
  left.forEach((s, i) => { v.setInt16(54 + i * 4, s, true); v.setInt16(56 + i * 4, right[i], true); });
  return v.buffer as ArrayBuffer;
}

test("what we write can be read back", async () => {
  const samples = Int16Array.from([0, 32767, -32768, 5]);
  expect(readWav(await writeWav({ rate: 16000, samples }).arrayBuffer())).toEqual({ rate: 16000, samples });
});

test("keeps the contact on the left and drops the agent on the right", () => {
  const sound = readWav(stereo(Int16Array.from([1, 2, 3]), Int16Array.from([9, 9, 9])));
  expect(sound).toEqual({ rate: RATE, samples: Int16Array.from([1, 2, 3]) });
});

test("a WAV that lies about its size is still read", () => {
  expect(readWav(stereo(Int16Array.from([1]), Int16Array.from([2]), 0xffffffff))!.samples).toHaveLength(1);
});

test("anything that isn't 16-bit WAV is left alone", () => {
  expect(readWav(new TextEncoder().encode("OggS".padEnd(80, "x")).buffer as ArrayBuffer)).toBeNull();
  expect(readWav(new ArrayBuffer(3))).toBeNull();
});

test("short sound stays whole", () => {
  expect(cutAtPauses({ rate: RATE, samples: speech(29) }, 29)).toEqual([[0, 29 * RATE]]);
});

test("long sound is cut inside the pauses, with nothing lost", () => {
  const pieces = cutAtPauses({ rate: RATE, samples: speech(70, [[20, 21], [45, 46]]) }, 29);
  expect(pieces).toHaveLength(3);
  expect(pieces[0][1]).toBeGreaterThan(20 * RATE);
  expect(pieces[0][1]).toBeLessThan(21 * RATE);
  expect(pieces[1][1]).toBeGreaterThan(45 * RATE);
  expect(pieces[1][1]).toBeLessThan(46 * RATE);
  pieces.forEach(([from, to], i) => {
    expect(to - from).toBeLessThanOrEqual(29 * RATE);
    expect(from).toBe(i ? pieces[i - 1][1] : 0);
  });
  expect(pieces.at(-1)![1]).toBe(70 * RATE);
});

test("someone who never pauses is still cut under the limit", () => {
  const pieces = cutAtPauses({ rate: RATE, samples: speech(100) }, 29);
  for (const [from, to] of pieces) expect(to - from).toBeLessThanOrEqual(29 * RATE);
});
