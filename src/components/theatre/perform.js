// The kitchen story on the stage. The page scrolls normally and the stage stays put for two screens. `p` (0 to 1) says how far the story is.
// It only moves things that Theatre.tsx has already put there, sixty times a second, so React isn't asked about any of it. Its types are in perform.d.ts.

/** Where each step stops, as a part of the scroll. */
export const AT = [0, .13, .27, .44, .61, .75, 1];

export function perform(stage, calm, tell) {
  const $ = s => stage.querySelector(s), $$ = s => [...stage.querySelectorAll(s)];
  const root = stage, story = $('.t-story'), pin = $('.t-pin');
  const off_ = new AbortController(), listen = (on, name, fn) => on.addEventListener(name, fn, { passive: name !== 'pointerdown', signal: off_.signal });
  const dark = matchMedia('(prefers-color-scheme: dark)'), isNight = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : dark.matches; };
  let loop = 0, gone_ = false;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => t * t * (3 - 2 * t);
  const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
  const path = (p, stops) => { let v = stops[0][1]; for (let i = 1; i < stops.length; i++) v += (stops[i][1] - stops[i - 1][1]) * seg(p, stops[i - 1][0], stops[i][0]); return v; };
  const back = t => { const c = 1.9; t = clamp(t) - 1; return 1 + (c + 1) * t * t * t + c * t * t; };
  // Scroll distance to story time. Something moves from the very first notch, and no step is longer than another.
  const WARP = [[0, .056], [.05, .105], [.2, .235], [.37, .39], [.53, .565], [.69, .69], [.82, .845], [1, 1]];
  const warp = x => { for (let i = 1; i < WARP.length; i++) if (x <= WARP[i][0]) { const [a, b] = WARP[i - 1], [c, d] = WARP[i]; return b + (d - b) * (x - a) / (c - a); } return 1; };



  const el = Object.fromEntries(['back','front','room','lit','glow','gap','cab','plate','lamp','wall','a1','a2','a3','trim','toran','rose','str','shs','red','carp','elec','p1','p2','d1','d2','hand','sign','slip','pakku','apron','hint','spot','shade','b1','b2','b3'].map(i => [i, $('.t-' + i)]));
  const caps = $$('.cap'), tags = $$('.tag');
  const part = Object.fromEntries(['carp', 'elec'].map(n => { const b = el[n]; return [n, { box: b, shd: b.querySelector('.shd'), ins: [...b.querySelectorAll('.in')], outs: [...b.querySelectorAll('.out')], heads: [...b.querySelectorAll('.head')], face: b.querySelector('.face'), eyes: [...b.querySelectorAll('.eye img')], hop: 9, a: 0, v: 0, ox: 0, oy: 0, vx: 0, vy: 0, tx: 0, ty: 0, held: false, wink: 2 + Math.random() * 3 }]; }));
  const at = (e, x, y, w) => { e.style.setProperty('--x', x); e.style.setProperty('--y', y); if (w) e.style.setProperty('--w', w); };

  let u, vw, vh, T, C, BY, H, floor, mob, tight, X, stringX, tagX = [], half;
  function measure() {
    vw = pin.clientWidth; vh = pin.clientHeight; if (!vh) return;
    mob = vw <= 640; floor = el.apron.offsetHeight;
    const stage = vh - floor;
    u = Math.min(Math.max(vw / 1500, stage / 640), stage / 520);
    root.style.setProperty('--u', u + 'px');
    T = stage / u; H = vh / u; C = T + (mob ? 760 : 660);
    BY = C + Math.max(H * .72, H - (mob ? 368 : 425));
    half = vw / 2 / u; tight = half < 480;
    X = mob ? Math.min(132, half - 122) : 190;
    part.carp.x = -X - (mob ? 4 : 16); part.elec.x = X;
    for (const n of ['carp', 'elec']) { part[n].k = mob ? .84 : .92; el[n].style.setProperty('--k', part[n].k); el[n].style.setProperty('--x', part[n].x); }
    el.room.style.setProperty('--rk', mob ? .74 : 1.02); el.room.style.setProperty('--rx', mob ? -40 : 0);
    const cab = tight ? [-half + 6, 372, 170] : [-524, 286, 240];
    at(el.gap, cab[0] + 14, cab[1] + 14, cab[2] - 28); at(el.cab, ...cab);
    at(el.lamp, -80, mob ? 392 : 332); at(el.glow, -500, mob ? 0 : -110);
    at(el.plate, mob ? half - 74 : 268, mob ? 312 : 300, 74);
    at(el.wall, -1600, T + 20); at(el.a1, -1200, T - 1150); at(el.a2, -1200, T - 1102); at(el.a3, -1200, T - 1064);
    at(el.trim, -1600, T + 14); at(el.toran, -1298, T - (mob ? 188 : 196), 2596);
    const far = clamp((half - 480) / 300);
    const pw = 250 + 170 * far, pin_ = mob ? 180 : 150 - far * 40; at(el.p1, -half - pin_, -130 + (1 - far) * 40, pw); at(el.p2, half + pin_ - pw, -130 + (1 - far) * 40, pw);
    at(el.d1, -half - 40 - (1 - far) * 120, T - 1010, 420); at(el.d2, half - 380 + (1 - far) * 120, T - 1010, 420);
    at(el.rose, -620, BY - 640, 1240);
    const hw = mob ? Math.min(610, half * 2 + 40) : 700, hs = hw / 700; at(el.hand, -hw / 2, BY - 217 * hs, hw); // the bar is 124 + 310 units from the top of the art
    const sw = mob ? 330 : 410; at(el.sign, -sw / 2, BY - 34 - sw * .762, sw);
    stringX = 74 * hs;
    [[T + 150, -1], [T + 390, 1], [T + (mob ? 610 : 600), -1]].forEach(([y, s], i) => { tagX[i] = s; at(tags[i], s < 0 ? (mob ? -half + 6 : -320) : (mob ? half - 262 : 110), y); });
    pin.dataset.ready = 1;
  }

  let cam = 0;
  const sx = x => vw / 2 + x * u, sy = y => vh - (y - cam) * u;
  const hang = 420;
  function joint(q, x, y) {
    const k = q.k, r = q.a * Math.PI / 180, dx = x * k, dy = (y - hang) * k;
    return [q.x + q.dx + dx * Math.cos(r) + dy * Math.sin(r), 4 + q.dy + hang * k - dx * Math.sin(r) + dy * Math.cos(r)];
  }
  const handOf = (q, side, deg) => { const r = deg * Math.PI / 180; return joint(q, side * 54 - Math.sin(r) * 98, 205 - Math.cos(r) * 98); };
  const line = ([x, y], [x2, y2], sag = 0, o = 0) => `M${(sx(x) + o).toFixed(1)} ${(sy(y) + o * .6).toFixed(1)}Q${(sx((x + x2) / 2) + sag + o).toFixed(1)} ${sy((y + y2) / 2).toFixed(1)} ${(sx(x2) + o).toFixed(1)} ${(sy(y2) + o * .6).toFixed(1)}`;
  const show = (e, o) => { o = o < .004 ? 0 : o; e.style.opacity = o; e.style.visibility = o ? 'visible' : 'hidden'; };

  let raw = 0, p = 0, goal = 0, was = 0, start = 0, mouse = [0, 0], light = [0, 0], wind = 0, word = '';
  const window01 = (p, a, b, f = .018) => seg(p, a, a + f) * (1 - seg(p, b - f, b));

  function draw(now, dt) {
    const t = now / 1000, still = calm; p = warp(raw);
    light[0] += (mouse[0] - light[0]) * Math.min(1, dt * 5); light[1] += (mouse[1] - light[1]) * Math.min(1, dt * 5);
    const up = path(p, [[.4, 0], [.565, 1], [.69, 1], [.815, 0]]);
    const base = -floor / u; cam = base + (C - base) * up;
    const move = `translate3d(0,${(cam * u).toFixed(2)}px,0)`;
    el.back.style.transform = move; el.front.style.transform = move;
    // Layers near you pass faster than layers further away.
    const deep = Math.sin(up * Math.PI) * 60 * u, lx = still ? 0 : light[0], ly = still ? 0 : light[1];
    el.a1.style.transform = `translate(${(lx * -4).toFixed(1)}px,${(deep * .5).toFixed(1)}px)`; el.a2.style.transform = `translate(${(lx * -8).toFixed(1)}px,${(deep * -.2).toFixed(1)}px)`; el.a3.style.transform = `translate(${(lx * -12).toFixed(1)}px,${(deep * -.7).toFixed(1)}px)`;
    el.room.style.transform = `translateX(calc(var(--u)*var(--rx,0) + ${(-lx * 16).toFixed(1)}px)) scale(var(--rk,1))`;
    const intro = still ? 1 : ease(clamp((t - start) / 1.5));
    el.p1.style.transform = `translateX(${(lx * 22).toFixed(1)}px) rotate(${(Math.sin(t * .8) * 1.2 + wind * .35).toFixed(2)}deg)`;
    el.p2.style.transform = `translateX(${(lx * 22).toFixed(1)}px) scaleX(-1) rotate(${(Math.sin(t * .8 + 2) * 1.2 - wind * .35).toFixed(2)}deg)`;
    el.d1.style.transform = `translateX(${((1 - intro) * half * .75 * u + lx * 10).toFixed(1)}px) skewX(${(wind * .1).toFixed(2)}deg)`; el.d2.style.transform = `translateX(${(-(1 - intro) * half * .75 * u + lx * 10).toFixed(1)}px) scaleX(-1) skewX(${(-wind * .1).toFixed(2)}deg)`;

    const s1 = window01(p, .1, .235), s2 = window01(p, .245, .4), s3 = window01(p, .85, .925), done = p > .845, joy = p > .9;
    const drop = still ? 1 : back((t - start - .35) / 1.1), drop2 = still ? 1 : back((t - start - .52) / 1.1);
    for (const [n, q, d, ph] of [['carp', part.carp, drop, 0], ['elec', part.elec, drop2, 1.7]]) {
      if (!still) {
        // A pendulum, pushed by scrolling and by your hand.
        const kx = q.held ? 260 : 70, cx = q.held ? 26 : 5;
        const ax = (q.tx - q.ox) * kx - q.vx * cx, ay = (q.ty - q.oy) * kx - q.vy * cx; q.vx += ax * dt; q.vy += ay * dt; q.ox += q.vx * dt; q.oy += q.vy * dt;
        q.v += (-q.a * 38 - q.v * 3 + wind * (n === 'carp' ? 26 : -22) + Math.sin(t * 1.25 + ph) * 26 - ax * .055) * dt; q.a = clamp(q.a + q.v * dt, -16, 16);
      }
      q.hop += dt; const hop = q.hop < .55 ? Math.sin(q.hop / .55 * Math.PI) * 46 : 0;
      const cheer = joy && !still ? Math.abs(Math.sin(t * 4.2 + ph)) * 16 * seg(p, .9, .93) : 0;
      q.dx = (n === 'carp' ? s1 * 12 : s2 * -8) + q.ox; q.dy = (1 - d) * 620 + hop + cheer + q.oy;
      q.box.style.transform = `translate(${(q.dx * u).toFixed(2)}px,${(-q.dy * u).toFixed(2)}px) rotate(${q.a.toFixed(3)}deg)`;
      // The shadow falls on the wall behind, away from the light.
      q.shd.style.transform = `translate(${((46 - lx * 34) * u).toFixed(1)}px,${((30 - ly * 14) * u).toFixed(1)}px) scale(1.03)`;
      const talks = n === 'carp' ? s1 > .5 : s2 > .5 || s3 > .5, f = q.face.classList;
      f.toggle('talk', talks && Math.sin(t * 17 + ph) + Math.sin(t * 11) > .1); f.toggle('happy', joy || q.held || q.hop < .8);
      q.wink -= dt; if (q.wink < 0) q.wink = 2.4 + Math.random() * 3.6; f.toggle('wink', q.wink < .13 && !still);
    }
    const c = part.carp, e = part.elec, breathe = Math.sin(t * 1.5) * 3;
    c.inA = path(p, [[.1, -16], [.135, -84], [.235, -84], [.255, -16], [.895, -16], [.925, -128]]) + breathe + s1 * Math.sin(t * 7) * 3;
    e.inA = path(p, [[.245, 16], [.275, 60], [.31, 60], [.345, 158], [.42, 158], [.7, 158], [.76, 16], [.895, 16], [.925, 128]]) - breathe + (p > .31 && p < .42 ? Math.sin(t * 6) * 3 : 0);
    c.outA = 12 + breathe * .7 + seg(p, .895, .925) * 44 - c.a * .8; e.outA = -12 - breathe * .7 - seg(p, .895, .925) * 40 - s2 * (1 - seg(p, .31, .345)) * 44 - e.a * .8;
    for (const q of [c, e]) { for (const i of q.ins) i.style.transform = `rotate(${q.inA.toFixed(2)}deg)`; for (const o of q.outs) o.style.transform = `rotate(${q.outA.toFixed(2)}deg)`; }
    const upLook = seg(p, .33, .37) * (1 - seg(p, .8, .84)), hero = 1 - seg(p, .1, .13);
    const eye = (q, x, y, tilt) => { for (const i of q.eyes) i.style.transform = `translate(${(x * u * q.k).toFixed(1)}px,${(y * u * q.k).toFixed(1)}px)`; for (const h of q.heads) h.style.transform = `rotate(${(tilt - q.a * .45).toFixed(2)}deg)`; };
    eye(c, hero * lx * 8 + (1 - hero) * (8 - upLook * 3), hero * ly * 5 - upLook * 6, Math.sin(t * 1.1) * 1.8 + s1 * 5 + upLook * 4 - s2 * 3);
    eye(e, hero * lx * 8 - (1 - hero) * (s1 * 8 + upLook * 5), hero * ly * 5 - upLook * 6, Math.sin(t * 1.2 + 2) * 1.8 - s1 * 4 + s2 * (1 - upLook) * Math.sin(t * 5) * 3 - upLook * 5);

    // Strings run from the bar in your hand to heads and hands.
    const top = x => [x, BY], hs = stringX / 74, mine = handOf(e, -1, e.inA);
    const ties = [[-262 * hs, handOf(c, -1, c.outA), c], [-200 * hs, joint(c, 0, 412), c], [-130 * hs, handOf(c, 1, c.inA), c], [200 * hs, joint(e, 0, 388), e], [262 * hs, handOf(e, 1, e.outA), e], [stringX, mine, e]];
    el.str.setAttribute('d', ties.map(([x, b, q]) => line(top(x), b, q.v * .12)).join(''));
    el.shs.setAttribute('d', up < .6 ? ties.map(([x, b, q]) => line(top(x), b, q.v * .12, (34 - lx * 24) * u)).join('') : '');
    const redOn = path(p, [[.31, 0], [.35, 1], [.83, 1], [.88, 0]]);
    el.red.setAttribute('d', line(top(stringX), mine, e.v * .12)); el.red.style.opacity = redOn;

    // Pakku does the chasing: asks, climbs, sits by your hand, slides down with the answer.
    const home = mob ? 0 : 6, seat = 232 * hs;
    const along = y => stringX + (mine[0] - stringX) * clamp((BY - y) / (BY - mine[1]));
    const gx = path(p, [[.056, tight ? 0 : 408], [.115, home - 26], [.235, home - 26], [.265, home + 22]]);
    let py = path(p, [[.385, 0], [.41, mine[1] - 20], [.565, BY - 60], [.59, BY + 14], [.685, BY + 14], [.7, BY - 60], [.815, 220], [.84, 0]]) + 2;
    const hold = seg(p, .385, .41) * (1 - seg(p, .565, .59)) + seg(p, .685, .7) * (1 - seg(p, .815, .84));
    const sit = seg(p, .565, .59) * (1 - seg(p, .685, .7));
    const ground = p < .5 ? gx : home, px = ground * (1 - hold - sit) + along(py + 60) * hold + seat * sit;
    const run = p > .056 && p < .115 ? Math.abs(Math.sin((p - .056) / .059 * Math.PI * 5)) * 34 : p > .235 && p < .265 ? Math.sin((p - .235) / .03 * Math.PI) * 40 : 0;
    py += (1 - hold - sit) * (run + (joy ? Math.abs(Math.sin(t * 5)) * 30 : Math.abs(Math.sin(t * 1.7)) * 5));
    const big = 1.06 + seg(p, .845, .89) * (mob ? .3 : .42);
    el.pakku.style.transform = `translate(${((px - 84) * u).toFixed(2)}px,${(-py * u).toFixed(2)}px) rotate(${(hold * Math.sin(p * 260) * 9 + (1 - hold) * Math.sin(t * 1.7) * 2).toFixed(2)}deg) scale(${big.toFixed(3)})`;
    el.pakku.classList.toggle('yay', hold > .5 || joy); el.pakku.classList.toggle('wink', !still && t % 4.3 < .13);
    const says = done ? '2 Jan' : sit > .5 ? 'aap!' : 'kab?'; if (says !== word) { word = says; el.pakku.querySelector('b').firstChild.nodeValue = says; } // compared with what we wrote, because the page may have translated it

    // Your answer travels down with Pakku and turns into the switches.
    const fly = seg(p, .825, .855), num = (n, k) => +el[n].style.getPropertyValue(k), plateX = num('plate', '--x') + 30, plateY = num('plate', '--y') + 30;
    el.slip.style.opacity = seg(p, .682, .695) * (1 - seg(p, .848, .858));
    el.slip.style.transform = `translate(${((px + (mob ? -200 : 66)) * (1 - fly) + (plateX - 85) * fly) * u}px,${-((py + 50) * (1 - fly) + plateY * fly) * u}px) rotate(${Math.sin(t * 2) * 3 - 3}deg) scale(${1 - fly * .6})`;
    el.plate.style.transform = `scale(${back((p - .85) / .02) * (p > .85)})`; el.plate.classList.toggle('on', p > .885);
    const night = isNight(), lit = Math.max(seg(p, .885, .91), night ? 1 : 0); el.lit.style.opacity = lit; el.glow.style.opacity = lit * .8; el.shade.style.opacity = 1 - lit * .85; el.lamp.classList.toggle('on', lit > .5);
    el.lamp.firstElementChild.style.transform = `rotate(${(Math.sin(t * 1.3) * 1.5 + wind * .3).toFixed(2)}deg)`;
    const fall = still ? +(p > .92) : clamp((p - .915) / .045), land = fall < 1 ? back(fall) : 1;
    el.cab.style.transform = `translateY(${-(1 - land) * 420 * u}px) rotate(${(1 - land) * -6}deg)`; el.cab.style.visibility = p > .914 ? 'visible' : 'hidden'; el.gap.style.opacity = 1 - seg(p, .925, .95);

    const cut = seg(p, .692, .725); tags.forEach((g, i) => { g.style.opacity = 1 - cut; g.style.transform = `translateY(${(cut * 260 * u).toFixed(1)}px) rotate(${((i % 2 ? 5 : -6) + Math.sin(t * 1.1 + i * 2) * 3 + wind * .8).toFixed(2)}deg)`; });
    const near = seg(p, .53, .6); el.sign.style.transform = `rotate(${(Math.sin(t * 1.5) * 1.1 + Math.sin(p * 90) * (1 - near) * 5).toFixed(2)}deg) scale(${(.9 + near * .1).toFixed(3)})`;
    el.rose.style.transform = `scale(${(.86 + near * .14).toFixed(3)}) rotate(${((1 - near) * -14).toFixed(2)}deg)`;
    const sink = vh < 420 ? 0 : up * vh * .06; pin.style.setProperty('--sink', sink.toFixed(1) + 'px'); el.apron.style.transform = `translateY(${sink.toFixed(1)}px)`;

    // A spotlight picks out whoever matters now.
    const fx = path(p, [[.1, 0], [.13, part.carp.x], [.235, part.carp.x], [.265, part.elec.x], [.4, part.elec.x], [.5, 0]]) + lx * 40 * hero;
    const fy = up > .02 ? vh * (.42 + .02 * Math.sin(t)) : sy(210) + ly * 16 * hero, tightSpot = 1 - .34 * Math.max(s1, s2);
    el.spot.style.transform = `translate(${(sx(fx) - vw).toFixed(1)}px,${(fy - vh).toFixed(1)}px) scale(${tightSpot.toFixed(3)})`; el.spot.style.opacity = (.62 + .38 * Math.max(s1, s2, near * (1 - seg(p, .69, .75))) - lit * .34).toFixed(3);

    const say = (b, o, q, side) => {
      show(b, o); if (!o) return;
      const [hx, hy] = joint(q, 0, tight ? 452 : 380), w = b.offsetWidth, h = b.offsetHeight;
      const x = tight ? clamp(sx(hx) - w / 2, 14, vw - w - 14) : side < 0 ? sx(hx) - 96 * u - w : sx(hx) + 96 * u;
      b.style.transform = `translate(${clamp(x, 14, vw - w - 14).toFixed(1)}px,${Math.max(12, sy(hy) - h * (tight ? 1 : .75)).toFixed(1)}px) scale(${(.8 + .2 * back(o)).toFixed(3)})`;
      b.style.transformOrigin = side < 0 ? '90% 100%' : '10% 100%';
    };
    say(el.b1, s1, c, -1); say(el.b2, s2 * (1 - seg(p, .375, .4)), e, 1); say(el.b3, s3, e, 1);

    const spans = [[-1, .1], [.104, .235], [.243, .335], [.345, .55], [.556, .69], [.7, .835], [.852, 2]];
    caps.forEach((k, i) => { const [a, b] = spans[i], o = still ? +!i : (i ? seg(p, a, a + .014) : 1) * (1 - seg(p, b - (i ? .012 : .034), b)); show(k, o); k.style.transform = i ? `translateY(${((1 - seg(p, a, a + .016)) * 22 - seg(p, b - .014, b) * 22).toFixed(1)}px)` : `translateY(${(-seg(p, .066, .1) * 30).toFixed(1)}px)`; });
    show(el.hint, still || 'ontouchstart' in window ? 0 : 1 - seg(raw, .005, .03));
    const now_ = AT.reduce((b, q, i) => raw >= q - .075 ? i : b, 0); if (now_ !== step) mark(now_);
  }


  const room4 = () => Math.max(1, story.offsetHeight - vh);
  const head = () => parseFloat(getComputedStyle(pin).top) || 0;
  let topOff = 0;
  const read = () => { goal = clamp((topOff - story.getBoundingClientRect().top) / room4()); };
  let last = 0, seen = true;
  function frame(now) {
    const gone = Math.min(.25, (now - last) / 1000 || .016), dt = Math.min(.034, gone); last = now;
    if (seen && vh) { read(); raw += (goal - raw) * (1 - Math.exp(-gone * 8)); if (Math.abs(goal - raw) < .0001) raw = goal; wind += (clamp((raw - was) / gone * 12, -9, 9) - wind) * Math.min(1, dt * 6); was = raw; draw(now, dt); }
    loop = requestAnimationFrame(frame);
  }

  // Moving by button: Back, Next, the beads, Play and Skip. Any touch, wheel or key hands the page back to you.
  let playing = 0, step = -1;
  const stop = () => { if (playing) tell.playing(false); playing = 0; };
  const spot = q => scrollY + story.getBoundingClientRect().top - topOff + room4() * q;
  function glide(to, secs, more) {
    const id = Math.random(); playing = id; const from = scrollY, t0 = performance.now();
    const tick = n => { if (playing !== id) return; const k = clamp((n - t0) / 1000 / secs); scrollTo({ top: from + (to - from) * ease(k), behavior: 'instant' }); if (k < 1) requestAnimationFrame(tick); else if (more) more(); else stop(); };
    requestAnimationFrame(tick);
  }
  function mark(i) { step = i; tell.step(i); }
  const go = i => { i = clamp(i, 0, AT.length - 1); stop(); glide(spot(AT[i]), .5 + Math.min(1.3, Math.abs(AT[i] - raw) * 5)); };
  const play = () => {
    if (playing) return stop();
    let i = raw > .97 ? 0 : step; if (!i) scrollTo({ top: spot(0), behavior: 'instant' });
    const on = () => { if (++i >= AT.length) return stop(); glide(spot(AT[i]), 1.5, () => { const id = Math.random(); playing = id; setTimeout(() => { if (playing === id) on(); }, i === 3 ? 500 : 1700); }); tell.playing(true); };
    on();
  };
  const answer = () => { stop(); glide(spot(.8), 1.3, () => glide(spot(1), 2.2)); };
  const skip = to => { stop(); to.scrollIntoView({ behavior: 'smooth' }); }; // a movement still going would pull the page back
  listen(window, 'wheel', stop); listen(window, 'touchmove', stop);
  listen(window, 'keydown', e => { if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('button,a,input')) stop(); });

  // Pick a puppet up by its strings.
  for (const n of ['carp', 'elec']) {
    const q = part[n], b = q.box; let x0, y0, moved;
    listen(b, 'pointerdown', e => { if (calm) return; x0 = e.clientX; y0 = e.clientY; moved = 0; q.held = true; b.setPointerCapture(e.pointerId); e.preventDefault(); });
    listen(b, 'pointermove', e => { if (!q.held) return; moved = Math.max(moved, Math.hypot(e.clientX - x0, e.clientY - y0)); q.tx = clamp((e.clientX - x0) / u, -210, 210); q.ty = clamp(-(e.clientY - y0) / u, -20, 230); });
    const off = () => { if (!q.held) return; q.held = false; q.tx = q.ty = 0; if (moved < 6) { q.hop = 0; q.v += 60; } };
    listen(b, 'pointerup', off); listen(b, 'pointercancel', off);
  }
  listen(window, 'pointermove', e => { if (e.pointerType === 'mouse') mouse = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });

  // Some languages need twice the room for the same words, so long captions get smaller until they fit under the stage.
  function snug() {
    for (const c of caps) {
      const room = c.clientHeight - parseFloat(getComputedStyle(c).paddingBottom), a = c.firstElementChild, z = c.lastElementChild;
      for (let f = 1; f > .4; f -= .06) {
        c.style.setProperty('--fit', f); c.style.setProperty('--fit-p', Math.max(.8, f));
        if (z.offsetTop + z.offsetHeight - a.offsetTop <= room && a.scrollWidth <= c.clientWidth) break;
      }
    }
  }
  /** The same for the two lines on the red sign. */
  function sign() {
    for (const e of $$('.t-sign p > *')) {
      e.style.setProperty('--fit', 1);
      const wide = e.offsetWidth / (el.sign.offsetWidth * .8);
      if (wide > 1) e.style.setProperty('--fit', 1 / wide);
    }
  }
  const fit = () => { measure(); sign(); topOff = head(); snug(); };
  stage.classList.toggle('still', calm);
  const sizes = new ResizeObserver(() => { fit(); if (vh) { read(); if (calm) { start = -9; raw = 0; draw(0, 0); } } }); sizes.observe(pin);
  const words = new ResizeObserver(() => { snug(); sign(); }); for (const c of caps) for (const e of c.children) words.observe(e); for (const e of $$('.t-sign p > *')) words.observe(e); // a new language, or a font that has just loaded
  const eyes = new IntersectionObserver(es => { seen = es[0].isIntersecting; }); eyes.observe(pin);
  fit(); read(); raw = was = goal; start = -9; mark(0); // everything stands in place behind the closed curtain, so it's already painted when it opens
  const pictures = [...$$('.t-scene img'), ...['apron', 'trim', 'toran', 'diya'].map(n => { const i = new Image(); i.src = `/theatre/${n}.webp`; return i; })].map(i => i.decode().catch(() => {}));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  Promise.race([Promise.all(pictures), wait(25000)]).then(() => wait(calm ? 0 : 900)).then(() => { if (gone_) return; pin.classList.add('open'); if (!calm) start = performance.now() / 1000 + .15; });
  if (calm) draw(0, 0); else loop = requestAnimationFrame(frame);
  return { go, play, answer, skip, end: () => { gone_ = true; stop(); cancelAnimationFrame(loop); sizes.disconnect(); words.disconnect(); eyes.disconnect(); off_.abort(); } };
}
