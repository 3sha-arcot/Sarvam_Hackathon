// The tear-off calendar, in WebGL2 and nothing else. It draws only paper and shadow, on top of the page's own wall.
// It's loaded after the page is readable, sleeps when nothing moves, and gives everything back when you leave.
import { drawBacking, drawFace, type Face } from "./faces";
import { FRAGMENT, VERTEX } from "./shaders";

const EYE = 1700, COLUMNS = 34, ROWS = 40, PILE = 9;
/** From where the lamp shines: up and to the left. */
const LAMP = normal([-0.46, 0.56, 0.69]);

type V3 = [number, number, number];
function normal([x, y, z]: V3): V3 { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

/** Turns by x, then y, then z about `pivot`, then moves. Column by column, as WebGL wants it. */
function turn(rx: number, ry: number, rz: number, pivot: V3, move: V3): Float32Array {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  const m = [c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c];
  const at = [0, 1, 2].map((i) => pivot[i] + move[i] - (m[i] * pivot[0] + m[i + 3] * pivot[1] + m[i + 6] * pivot[2]));
  return new Float32Array([m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, at[0], at[1], at[2], 1]);
}

/** A page on its way down. `from` is how far you had already pulled it. */
interface Falling { face: number; age: number; from: number; side: number }

export interface Scene {
  tear: () => void;
  /** 0 is flat and 1 is nearly off. Null lets go: far enough and it tears, or else it falls back. */
  pull: (amount: number | null) => void;
  /** Where the pointer is, from -1 to 1. */
  lean: (x: number, y: number) => void;
  setNight: (night: boolean) => void;
  /** Stops the clock while it can't be seen. */
  setAwake: (awake: boolean) => void;
  destroy: () => void;
}

export function createScene(canvas: HTMLCanvasElement, anchor: HTMLElement, { faces, first, family, night, onPage, onDead }: {
  faces: Face[]; first: number; family: string; night: boolean;
  /** A page came off, and this one is on top now. */
  onPage: (index: number) => void;
  /** It was too slow, or the browser took the graphics card away. The plain page should come back. */
  onDead: () => void;
}): Scene | null {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("The calendar's shaders didn't start.", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const spots = new Map<string, WebGLUniformLocation | null>();
  const u = (name: string) => { if (!spots.has(name)) spots.set(name, gl.getUniformLocation(program, name)); return spots.get(name)!; };

  // One grid for bending pages. Its first two triangles aren't enough for flat ones, so those get their own.
  const grid = mesh(COLUMNS, ROWS), flat = mesh(1, 1);
  function mesh(cols: number, rows: number) {
    const points: number[] = [], order: number[] = [];
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) points.push(x / cols, y / rows);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const a = y * (cols + 1) + x, b = a + cols + 1;
      order.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const vao = gl!.createVertexArray(), at = gl!.createBuffer(), list = gl!.createBuffer();
    gl!.bindVertexArray(vao);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, at);
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(points), gl!.STATIC_DRAW);
    gl!.enableVertexAttribArray(0);
    gl!.vertexAttribPointer(0, 2, gl!.FLOAT, false, 0, 0);
    gl!.bindBuffer(gl!.ELEMENT_ARRAY_BUFFER, list);
    gl!.bufferData(gl!.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), gl!.STATIC_DRAW);
    return { vao, count: order.length };
  }
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  function picture(source: HTMLCanvasElement) {
    const t = gl!.createTexture();
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
    if (sharp) gl!.texParameterf(gl!.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }
  const BACK_RATIO = 1.5;
  const prints = faces.map((f) => picture(drawFace(f, family)));
  const backing = picture(drawBacking(family, BACK_RATIO));

  const SHADOW = 1024;
  const dark = gl.createTexture(), lampView = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, dark);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, lampView);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dark, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, prints[0]); // so the shadow picture is never read while it's being drawn

  gl.uniform1i(u("face"), 0);
  gl.uniform1i(u("dark"), 1);
  gl.uniform1f(u("eye"), EYE);
  const right = normal(cross([0, 1, 0], LAMP)), up = cross(LAMP, right);
  gl.uniformMatrix3fv(u("lamp"), false, [...right, ...up, ...LAMP]);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // What changes from frame to frame.
  let page = first, pulled = 0, held = false;
  let falling: Falling[] = [];
  const swing = { at: 0, speed: 0 }, tilt = { x: 0, y: 0, toX: 0, toY: 0 };
  let w = 0, h = 0, cx = 0, cy = 0, tall = 0, across = 0, scale = Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 1.75);
  let frame = 0, last = 0, awake = true, slow = 0, dead = false;

  function measure() {
    const box = canvas.getBoundingClientRect(), a = anchor.getBoundingClientRect();
    across = box.width; tall = box.height;
    w = a.width; h = a.height; cx = a.left - box.left + w / 2; cy = a.top - box.top + h / 2;
    const pw = Math.round(across * scale), ph = Math.round(tall * scale);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    wake();
  }

  function piece(kind: number, x: number, y: number, pw: number, ph: number, lift: number, model: Float32Array, more: {
    print?: WebGLTexture | null; paint?: number[]; curl?: number[]; wave?: [number, number];
  } = {}) {
    const bent = !!more.curl;
    gl!.uniform1i(u("kind"), kind);
    gl!.uniformMatrix4fv(u("model"), false, model);
    gl!.uniform4f(u("rect"), x, y, pw, ph);
    gl!.uniform1f(u("lift"), lift);
    gl!.uniform4fv(u("curl"), more.curl ?? [0, 1, 0, 1]);
    gl!.uniform2fv(u("wave"), more.wave ?? [0, 0]);
    gl!.uniform4fv(u("paint"), more.paint ?? [1, 1, 1, 1]);
    if (more.print) { gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, more.print); }
    const shape = bent ? grid : flat;
    gl!.bindVertexArray(shape.vao);
    gl!.drawElements(gl!.TRIANGLES, shape.count, gl!.UNSIGNED_SHORT, 0);
  }

  /** The roll starts at the bottom corner and ends up nearly level, as when you pull a page off its holes. */
  function rolled(amount: number): number[] {
    const [dx, dy] = normal([mix(0.78, 0.16, ease(amount)), mix(0.62, 1, ease(amount)), 0]);
    return [amount * 0.9 * (w * dx + h * dy), w * mix(0.085, 0.2, amount), dx, dy];
  }

  function things(hang: Float32Array, fromLamp: boolean) {
    const left = -w / 2, top = h / 2, nail = top + h * 0.5;
    const bw = w * 1.12, bh = bw * BACK_RATIO, bt = top + h * 0.3;
    // The string, the nail and the board.
    const hole = bw * 0.3, drop = nail - bt + 10, long = Math.hypot(hole, drop), lean = Math.atan2(hole, drop);
    // The string is too thin for the shadow picture, so its shadow is a second, fainter string.
    if (!fromLamp) for (const side of [-1, 1]) {
      const m = times(hang, turn(0, 0, side * lean, [0, nail, 0], [0, 0, 0]));
      const fall = turn(0, 0, 0, [0, 0, 0], [4, -5, 0]);
      for (const [wide, a] of [[7, 0.05], [4, 0.08]]) piece(1, -wide / 2, nail, wide, long, 1, times(fall, m), { paint: [0.05, 0.17, 0.2, a] });
      piece(1, -1.4, nail, 2.8, long, 7, m, { paint: [0.85, 0.57, 0.04, 1] });
    }
    piece(2, -7, nail + 7, 14, 14, 12, hang, { paint: [0.36, 0.38, 0.4, 1] });
    piece(0, -bw / 2, bt, bw, bh, 4, hang, { print: backing });
    // The pages under the top one, each a hair out of line.
    for (let i = 0; i < PILE; i++) {
      const under = PILE - i, tone = i % 2 ? 0.93 : 0.985;
      piece(1, left + Math.sin(i * 5.1) * 0.9 + under * 0.22, top - under * 0.95, w, h, 6 + i * 1.7, hang, { paint: [tone, tone * 0.992, tone * 0.965, 1] });
    }
    const z = 6 + PILE * 1.7;
    const showing = pulled > 0.002 ? (page + 1) % faces.length : page;
    piece(0, left, top, w, h, z, hang, { print: prints[showing] });
    if (pulled > 0.002) piece(0, left, top, w, h, z + 1.2, hang, { print: prints[page], curl: rolled(pulled) });
    for (const f of falling) sheet(f, left, top, z + 1.6, hang);
  }

  /** First it rolls up off the pad. Then it comes loose, opens out and flutters down. */
  function sheet(f: Falling, left: number, top: number, z: number, hang: Float32Array) {
    const PEEL = 0.5, peel = Math.min(1, f.from + (f.age / PEEL) * (1 - f.from));
    const loose = Math.max(0, f.age - PEEL * (1 - f.from) * 0.82);
    const open = 1 - Math.exp(-3.4 * loose);
    const [far, radius, dx, dy] = rolled(ease(peel) * 0.96);
    const curl = [mix(far, (w * dx + h * dy) * 0.5, open), mix(radius, w * 0.62, open), dx, dy];
    if (loose === 0) return piece(0, left, top, w, h, z, hang, { print: prints[f.face], curl });
    const move: V3 = [
      f.side * w * (0.3 * loose * loose + 0.2 * Math.sin(loose * 3.1) * Math.min(1, loose * 2)),
      h * 0.16 * Math.sin(Math.min(loose, 0.5) * 6.28) - w * (1.9 * loose * loose) / (1 + 0.42 * loose),
      w * 0.62 * (1 - Math.exp(-2.6 * loose)),
    ];
    const grow = Math.min(1, loose * 1.6);
    const m = turn(-0.95 * Math.sin(loose * 2.5) * grow, f.side * 0.75 * Math.sin(loose * 1.9 + 0.5) * grow, -f.side * 0.55 * Math.sin(loose * 1.6) * grow, [0, 0, 0], move);
    piece(0, left, top, w, h, 6 + z * (1 - open), m, { print: prints[f.face], curl, wave: [w * 0.03 * open, loose * 7] });
  }

  function draw(now: number) {
    frame = 0;
    if (dead || !w) return;
    const step = Math.min(0.04, last ? (now - last) / 1000 : 0.016);
    // Two seconds of slow frames: draw fewer pixels first, and give up if that doesn't help.
    if (last && now - last > 34) slow++; else slow = Math.max(0, slow - 1);
    if (slow > 24) {
      slow = 0;
      if (scale > 1) { scale = 1; last = now; return measure(); }
      destroy();
      return onDead();
    }
    last = now;

    swing.speed += (-46 * swing.at - 2.6 * swing.speed) * step;
    swing.at += swing.speed * step;
    tilt.x += (tilt.toX - tilt.x) * Math.min(1, step * 7);
    tilt.y += (tilt.toY - tilt.y) * Math.min(1, step * 7);
    if (!held && pulled > 0) pulled = pulled < 0.004 ? 0 : pulled * Math.exp(-13 * step);
    for (const f of falling) f.age += step;
    falling = falling.filter((f) => f.age < 3.4);

    const hang = turn(tilt.y * 0.05, tilt.x * 0.09, swing.at, [0, h, 0], [0, 0, 0]);
    const area: V3 = [Math.max(w * 1.75, h * 1.5), -h * 0.12, w * 2.4];
    gl!.uniform3fv(u("lampArea"), area);
    gl!.uniform2f(u("view"), across, tall);
    gl!.uniform2f(u("center"), cx, cy);
    gl!.uniform1f(u("night"), night ? 1 : 0);

    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, null); // it can't be read while it's being drawn
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, lampView);
    gl!.viewport(0, 0, SHADOW, SHADOW);
    gl!.clear(gl!.DEPTH_BUFFER_BIT);
    gl!.colorMask(false, false, false, false);
    gl!.uniform1i(u("fromLamp"), 1);
    things(hang, true);

    gl!.colorMask(true, true, true, true);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    gl!.uniform1i(u("fromLamp"), 0);
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, dark);
    // Only the wall near the calendar can be in shadow, so only that part costs anything.
    const wall = turn(0, 0, 0, [0, 0, 0], [0, 0, 0]), reach = w * 1.55;
    piece(3, -reach, h * 1.35, reach * 2, h * 3.1, 0, wall);
    things(hang, false);

    const settled = !falling.length && !held && pulled === 0 && Math.abs(swing.at) + Math.abs(swing.speed) < 0.0006
      && Math.abs(tilt.toX - tilt.x) + Math.abs(tilt.toY - tilt.y) < 0.004;
    if (settled) last = 0; else wake();
  }
  function wake() { if (!frame && awake && !dead) frame = requestAnimationFrame(draw); }

  function tear(from = 0) {
    if (dead) return;
    if (falling.length > 3) falling.shift();
    falling.push({ face: page, age: 0, from, side: page % 2 ? -1 : 1 });
    pulled = 0;
    page = (page + 1) % faces.length;
    swing.speed += (page % 2 ? 1 : -1) * 0.2;
    onPage(page);
    wake();
  }
  function destroy() {
    if (dead) return;
    dead = true;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    gl!.getExtension("WEBGL_lose_context")?.loseContext(); // frees the textures and buffers at once
  }
  const lost = (e: Event) => { e.preventDefault(); if (!dead) { destroy(); onDead(); } };
  canvas.addEventListener("webglcontextlost", lost);
  const sizes = new ResizeObserver(measure);
  sizes.observe(canvas);
  sizes.observe(anchor);
  measure();

  return {
    tear: () => tear(), destroy,
    pull(amount) {
      if (amount !== null) { held = true; pulled = Math.min(1, Math.max(0, amount)); }
      else if (held) { held = false; if (pulled > 0.32) tear(pulled); }
      wake();
    },
    lean(x, y) { tilt.toX = x; tilt.toY = y; wake(); },
    setNight(to) { night = to; wake(); },
    setAwake(to) { awake = to; last = 0; if (to) wake(); else { cancelAnimationFrame(frame); frame = 0; } },
  };
}

/** a after b. */
function times(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
