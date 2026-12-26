// Small sounds made on the spot, so there is nothing to download.
type Note = [hz: number, at: number, long: number, to?: number];
const SOUNDS = {
  boop: [[520, 0, 0.1, 880]],
  land: [[170, 0, 0.13, 70]],
  add: [[587, 0, 0.09], [880, 0.09, 0.14]],
  soon: [[659, 0, 0.12], [659, 0.17, 0.12]],
  due: [[659, 0, 0.16], [784, 0.16, 0.16], [1047, 0.32, 0.34]],
  party: [[523, 0, 0.1], [659, 0.09, 0.1], [784, 0.18, 0.1], [1047, 0.27, 0.16], [784, 0.43, 0.09], [1047, 0.52, 0.4]],
  dizzy: [[620, 0, 0.5, 240]],
} satisfies Record<string, Note[]>;

let ctx: AudioContext | null = null;
export function play(name: keyof typeof SOUNDS) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state !== "running") void ctx.resume().catch(() => {}); // a browser waits for the first click
    const start = ctx.currentTime + 0.01;
    for (const [hz, at, long, to] of SOUNDS[name] as Note[]) {
      const tone = ctx.createOscillator(), level = ctx.createGain(), from = start + at;
      tone.type = "triangle";
      tone.frequency.setValueAtTime(hz, from);
      if (to) tone.frequency.exponentialRampToValueAtTime(to, from + long);
      level.gain.setValueAtTime(0.0001, from);
      level.gain.exponentialRampToValueAtTime(0.14, from + 0.012);
      level.gain.exponentialRampToValueAtTime(0.0001, from + long);
      tone.connect(level).connect(ctx.destination);
      tone.start(from);
      tone.stop(from + long + 0.02);
    }
  } catch { /* No sound here. The words say it too. */ }
}
