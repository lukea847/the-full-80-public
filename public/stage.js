// Cartoon match view. Field is 100 m long (x) and 60 m deep (y), drawn side-on with a slant.
const INK = '#1d1a26', SKIN = '#c98a5b', HAIR = ['#2a1b16', '#5b3420', '#1d1a26', '#8a5a2b', '#c98f3d'];
const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), seg = (t, a, b) => clamp((t - a) / (b - a || 1), 0, 1);
// Attack shape: [depth behind the ball, spot across the field] by jersey index. Forwards sit in tight, backs in a staggered line.
const ATT = [[16, 33], [9, 4], [8, 13], [8, 47], [9, 56], [9, 39], [7, 20], [6, 24], [1.6, 30], [6, 36], [6.5, 9], [6.5, 51], [8.5, 28]];

function jerseyFill(c, k, x, y, w, h) {
  c.fillStyle = k.a; c.fillRect(x, y, w, h); c.fillStyle = k.b;
  if (k.pat === 'hoops') for (let i = 0; i < 2; i++) c.fillRect(x, y + h * (.22 + i * .42), w, h * .2);
  else if (k.pat === 'vee') { c.beginPath(); c.moveTo(x, y + h * .12); c.lineTo(x + w / 2, y + h * .5); c.lineTo(x + w, y + h * .12); c.lineTo(x + w, y + h * .38); c.lineTo(x + w / 2, y + h * .78); c.lineTo(x, y + h * .38); c.fill(); }
  else if (k.pat === 'band') { c.fillRect(x, y + h * .24, w, h * .16); c.fillStyle = k.c; c.fillRect(x, y + h * .4, w, h * .14); c.fillStyle = k.b; c.fillRect(x, y + h * .54, w, h * .16); }
  else if (k.pat === 'yoke') { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + h * .3); c.lineTo(x + w / 2, y + h * .5); c.lineTo(x, y + h * .3); c.fill(); }
  else if (k.pat === 'stripes') { for (let i = 0; i < 3; i++) c.fillRect(x + w * (.14 + i * .29), y, w * .14, h); }
  else if (k.pat === 'sash') { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * .35, y); c.lineTo(x + w, y + h * .72); c.lineTo(x + w, y + h); c.lineTo(x + w * .8, y + h); c.lineTo(x, y + h * .3); c.fill(); }
  else if (k.pat === 'pole') { c.fillRect(x + w * .32, y, w * .36, h); c.fillStyle = k.c; c.fillRect(x + w * .43, y, w * .14, h); }
  else if (k.pat === 'quarters') { c.fillRect(x + w / 2, y, w / 2, h / 2); c.fillStyle = k.c; c.fillRect(x, y + h / 2, w / 2, h / 2); }
  else if (k.pat === 'halves') { c.fillRect(x + w / 2, y, w / 2, h); if (k.c !== k.b) { c.fillStyle = k.c; c.fillRect(x + w * .44, y, w * .12, h); } }
  else if (k.pat === 'diag') { for (let i = 0; i < 3; i++) { const u = i * .52 - .34; c.fillStyle = i === 1 ? k.c : k.b; c.beginPath(); c.moveTo(x, y + h * (u + .5)); c.lineTo(x + w, y + h * u); c.lineTo(x + w, y + h * (u + .24)); c.lineTo(x, y + h * (u + .74)); c.fill(); } }
  else if (k.pat === 'pins') { for (let i = 0; i < 5; i++) c.fillRect(x + w * (.08 + i * .2), y, w * .05, h); }
  else if (k.pat === 'sleeves') { c.fillRect(x, y, w * .22, h); c.fillRect(x + w * .78, y, w * .22, h); if (k.c !== k.b) { c.fillStyle = k.c; c.fillRect(x + w * .22, y, w * .05, h); c.fillRect(x + w * .73, y, w * .05, h); } }
  else if (k.pat === 'diamond') { c.beginPath(); c.moveTo(x + w / 2, y + h * .06); c.lineTo(x + w * .92, y + h / 2); c.lineTo(x + w / 2, y + h * .94); c.lineTo(x + w * .08, y + h / 2); c.fill(); }
  else if (k.pat === 'dhalf') { c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill(); }
  else if (k.pat === 'checks') { for (let r = 0; r < 4; r++) for (let i = r % 2; i < 4; i += 2) c.fillRect(x + w * i / 4, y + h * r / 4, w / 4, h / 4); }
  else c.fillRect(x, y + h * .78, w, h * .22);
}
// Poses: [body tilt, back arm x,y, front arm x,y, crouch 0-1]
const POSE = {
  crouch: [.55, .16, .2, .2, .22, .8], ptb: [.85, .12, .24, .2, .24, .9], pass: [.12, .2, .02, .27, -.02, .15], grab: [.4, .24, .02, .28, .06, .3], drive: [.42, -.12, .15, .12, .12, .35],
  fend: [.1, -.08, .16, .33, -.05, .1], step: [-.12, -.16, .06, .12, .12, .5], fly: [-1.05, -.2, -.14, .22, -.2, 0], cheer: [0, -.13, -.32, .14, -.32, 0], flex: [0, -.2, -.14, .22, -.14, .2], kick: [-.22, -.22, -.04, .2, -.12, 0], leap: [0, .06, -.34, .14, -.34, 0], ready: [.18, -.02, .2, .16, .14, .45], bind: [1.0, .26, -.03, .3, .01, .65], pin: [0, -.03, .24, .04, .24, 0], goggles: [.05, .17, -.17, .1, -.19, .1], bowl: [.6, -.22, -.02, .22, .24, .6], proud: [-.1, -.16, .1, .1, .06, 0], bow: [-.08, -.12, .02, .36, -.05, .15], loosed: [-.06, -.2, -.12, .36, -.05, .1], up1: [0, -.04, .2, .05, -.4, 0], wings: [.12, -.34, .02, .34, .02, .1], sore: [.16, -.06, .2, .1, -.24, .8], kneel: [-.22, -.28, -.08, .28, -.1, .95], sleep: [.12, .14, -.2, .06, -.2, .1], phone: [0, -.1, .12, .32, -.24, 0], tapit: [.5, .12, .24, .2, .22, .7], sig: [0, -.04, .2, .34, -.16, 0], point: [.1, -.04, .2, .3, .12, 0], sc: [0, .12, -.04, .16, -.04, 0], five: [.05, -.06, .18, .2, -.3, .05], high: [0, -.05, .2, .14, -.34, 0], hold: [.1, .16, .1, .14, .08, .1]
};
// One little footballer. h is standing height in px, feet at 0,0.
function guy(c, x, y, h, o) {
  const T = (o.t || 0) * 11 + (o.n || 0), q = Math.sin(T); // moving poses are worked out here
  const V = o.view, P = o.pose === 'shuffle' ? [.12 * q, .2 * q, .13, .22 * q, .13, .22] : o.pose === 'shine' ? [.75, .22 + .09 * Math.sin(T * 2), .2, .2 - .09 * Math.sin(T * 2), .22, .95] : o.pose === 'clap' ? [.03, .21 - .05 * q, .03, .05 + .05 * q, .03, .1] : o.pose === 'row' ? [.5 + .35 * Math.sin(T * .55), .24, .02 + .05 * Math.sin(T * .55), .3, .04, .98] : o.pose === 'robot' ? [[0, .2, .02, .2, -.2, .1], [0, -.2, -.2, .2, .2, .1], [0, .2, -.2, -.02, .24, .1], [0, -.2, .2, .22, 0, .1]][Math.floor(T / 4.2) % 4] : o.pose === 'jab' ? [.15, q > 0 ? .34 : .08, -.04, q > 0 ? .08 : .36, -.06, .3] : o.pose === 'sit' ? [0, .22 - .06 * Math.sin(T * 1.6), .02, .04 + .06 * Math.sin(T * 1.6), .02, .95] : POSE[o.pose], down = o.pose === 'down' || o.pose === 'dive', holds = o.ball;
  c.save(); c.translate(x, y); const z = o.z || 0; c.fillStyle = `rgba(20,50,20,${z ? .2 : .3})`; c.beginPath(); c.ellipse(0, 0, h * .3 * (down ? 1.6 : 1), h * .09, 0, 0, 7); c.fill();
  c.translate(0, -z); c.scale(o.face < 0 ? -1 : 1, 1); c.lineJoin = c.lineCap = 'round';
  const sq = P ? P[5] : 0, dy = sq * h * .1;
  if (o.rot) { c.translate(0, -h * .45); c.rotate(o.rot); c.translate(0, h * .45); }
  if (down) { c.translate(-h * .3, -h * .12); c.rotate(o.pose === 'dive' ? 1.38 : 1.5); } else if (o.pose === 'fly') { c.translate(0, -h * .3); c.rotate(P[0]); c.translate(0, h * .3); } else c.rotate(((P ? P[0] * .55 : o.run ? .15 : 0) * (V ? .25 : 1)) + (o.lean || 0));
  const s = o.run ? Math.sin(o.ph) : o.pose === 'fly' ? .8 : o.pose === 'step' ? .9 : o.pose === 'shuffle' ? Math.sin(T * .5) * 1.1 : 0, bob = o.run ? Math.abs(Math.cos(o.ph)) * h * .025 : o.pose === 'shuffle' ? Math.abs(q) * h * .05 : 0; c.translate(0, -bob);
  const leg = (dx, sw, hi) => {
    if (V && !hi) { const fy = -Math.max(0, sw) * h * .2, kx = dx * 1.25 + sq * Math.sign(dx) * h * .08, fx = dx * 1.15; c.strokeStyle = INK; c.lineWidth = h * .15; c.beginPath(); c.moveTo(dx, -h * .3 + dy); c.lineTo(kx, -h * .16 + fy * .6 + dy * .4); c.lineTo(fx, -h * .03 + fy); c.stroke(); c.strokeStyle = SKIN; c.lineWidth = h * .09; c.stroke(); c.strokeStyle = o.k.a; c.beginPath(); c.moveTo(kx, -h * .13 + fy * .8); c.lineTo(fx, -h * .04 + fy); c.stroke(); c.fillStyle = INK; c.beginPath(); c.ellipse(fx, -h * .025 + fy, h * .06, h * .045, 0, 0, 7); c.fill(); return; }
    const kx = dx + sw * h * .13 + sq * h * .05, fx = hi ? dx + h * (hi === 2 ? .24 : .3) : dx + sw * h * .24, fy = hi ? -h * (hi === 2 ? .13 : .3) : -Math.max(0, -sw) * h * .12;
    c.strokeStyle = INK; c.lineWidth = h * .15; c.beginPath(); c.moveTo(dx, -h * .3 + dy); c.lineTo(kx, -h * .16 + fy * .4 + dy * .4); c.lineTo(fx, -h * .03 + fy); c.stroke();
    c.strokeStyle = SKIN; c.lineWidth = h * .09; c.stroke(); c.strokeStyle = o.k.a; c.beginPath(); c.moveTo(kx, -h * .14 + fy * .4); c.lineTo(fx, -h * .04 + fy); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.ellipse(fx + h * .03, -h * .025 + fy, h * .085, h * .045, hi ? -.6 : 0, 0, 7); c.fill();
  };
  const arm = (sx, a, b) => { c.strokeStyle = INK; c.lineWidth = h * .13; c.beginPath(); c.moveTo(sx, -h * .56); c.lineTo(sx + a * h, -h * .56 + b * h); c.stroke(); c.strokeStyle = SKIN; c.lineWidth = h * .075; c.stroke(); };
  leg(-h * .07, -s - (o.pose === 'ready' || o.pose === 'grab' ? .5 : 0)); leg(h * .07, s + (o.pose === 'ready' || o.pose === 'grab' ? .5 : 0), o.pose === 'kick' ? 1 : o.pose === 'proud' ? 2 : 0);
  c.save(); c.translate(0, dy); if (P && sq > .5) { c.translate(0, -h * .3); c.rotate(P[0] * .55); c.translate(0, h * .3); }
  arm(-h * (V ? .15 : .1), P ? (V ? Math.min(P[1], -.06) : P[1]) : V ? -.06 : s * .17, P ? P[2] : V ? .17 - Math.max(0, s) * .14 : .17 - Math.abs(s) * .05);
  c.strokeStyle = INK; c.lineWidth = Math.max(1, h * .035);
  c.fillStyle = o.k.s; c.beginPath(); c.roundRect(-h * .15, -h * .38, h * .3, h * .15, h * .04); c.fill(); c.stroke();
  c.save(); c.beginPath(); c.roundRect(-h * .18, -h * .64, h * .36, h * .3, h * .07); c.clip(); jerseyFill(c, o.k, -h * .18, -h * .64, h * .36, h * .3); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(-h * .18, -h * .64, h * .1, h * .3); c.restore();
  c.beginPath(); c.roundRect(-h * .18, -h * .64, h * .36, h * .3, h * .07); c.stroke();
  if (V === 'b' && o.num) { c.save(); if (o.face < 0) c.scale(-1, 1); c.font = `700 ${h * .2}px Rubik,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = h * .05; c.strokeStyle = INK; c.strokeText(o.num, 0, -h * .48); c.fillStyle = '#fff'; c.fillText(o.num, 0, -h * .48); c.restore(); c.strokeStyle = INK; c.lineWidth = Math.max(1, h * .035); }
  c.fillStyle = SKIN; c.beginPath(); c.arc(V ? 0 : h * .02, -h * .79, h * .185, 0, 7); c.fill(); c.stroke();
  if (V) {
    const cap = o.n % 4 === 3, hc = cap ? (o.k.b === '#ffffff' ? o.k.a : o.k.b) : HAIR[o.n % 5]; c.fillStyle = hc; c.beginPath(); if (V === 'b') c.arc(0, -h * .8, h * .19, 2.6, 6.8); else { c.arc(0, -h * .8, h * .19, 3.2, 6.22); c.quadraticCurveTo(0, -h * .93, -h * .18, -h * .8); } c.fill(); if (cap) c.stroke();
    if (V === 'f') { for (const q of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(q * h * .065, -h * .78, h * .045, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(q * h * .065, -h * .775, h * .024, 0, 7); c.fill(); } c.strokeStyle = INK; c.lineWidth = Math.max(1, h * .025); c.beginPath(); if (o.pose === 'cheer' || o.pose === 'flex' || o.smile) c.arc(0, -h * .71, h * .05, 0, 3.14); else { c.moveTo(-h * .035, -h * .69); c.lineTo(h * .035, -h * .69); } c.stroke(); }
    if (holds) ball(c, V === 'f' ? h * .06 : h * .2, -h * .47, h * .13, .5); arm(h * .15, P ? (P[3] < 0 ? .06 : P[3]) : holds ? (V === 'f' ? -.04 : .06) : .06, P ? P[4] : holds ? .12 : .17 - Math.max(0, -s) * .14); c.restore(); c.restore(); return;
  }
  if (o.n % 4 === 3) { c.fillStyle = o.k.b === '#ffffff' ? o.k.a : o.k.b; c.beginPath(); c.arc(h * .02, -h * .79, h * .19, 2.7, 6.0); c.lineTo(h * .02, -h * .76); c.closePath(); c.fill(); c.stroke(); }
  else { c.fillStyle = HAIR[o.n % 5]; c.beginPath(); c.arc(h * .02, -h * .8, h * .19, 2.9, 5.9); c.quadraticCurveTo(h * .02, -h * .9, -h * .165, -h * .76); c.fill(); if (o.n % 5 === 1) c.fillRect(-h * .21, -h * .82, h * .09, h * .2); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(h * .1, -h * .79, h * .05, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = INK;
  if (o.pose === 'fly' || o.dazed) { c.lineWidth = h * .025; c.beginPath(); c.moveTo(h * .08, -h * .785); c.lineTo(h * .15, -h * .785); c.stroke(); } else { c.beginPath(); c.arc(h * .118, -h * .787, h * .025, 0, 7); c.fill(); }
  c.lineWidth = Math.max(1, h * .025); c.beginPath(); if (o.pose === 'cheer' || o.pose === 'flex' || holds) c.arc(h * .11, -h * .71, h * .04, 0, 3.1); else if (o.pose === 'fly') { c.arc(h * .12, -h * .69, h * .035, 0, 7); } else { c.moveTo(h * .08, -h * .69); c.lineTo(h * .15, -h * .69); } c.stroke();
  if (holds) ball(c, o.pose === 'fend' ? -h * .06 : h * .19, -h * .47, h * .13, .5);
  arm(h * .1, P ? P[3] : holds ? .12 : -s * .17, P ? P[4] : holds ? .12 : .17 - Math.abs(s) * .05);
  c.restore(); c.restore();
}
function ball(c, x, y, r, a) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#fff6e4'; c.strokeStyle = INK; c.lineWidth = Math.max(1, r * .22); c.beginPath(); c.ellipse(0, 0, r * 1.25, r * .8, 0, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = '#e8432e'; c.beginPath(); c.moveTo(-r * .45, -r * .68); c.lineTo(-r * .45, r * .68); c.moveTo(r * .45, -r * .68); c.lineTo(r * .45, r * .68); c.stroke(); c.restore();
}
// Smooth curve through points, sampled so a runner covers it at an even pace
function curve(pts) {
  const P = [pts[0], ...pts, pts.at(-1)], o = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 14; k++) { const t = k / 14, [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1)]); }
  o.push(pts.at(-1)); const L = [0]; for (let i = 1; i < o.length; i++) L.push(L[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
  const len = L.at(-1); return { len, at: u => { const s = clamp(u, 0, 1) * len; let i = L.findIndex(v => v >= s); if (i < 1) i = 1; const t = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), a = o[i - 1], b = o[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)]; }, near: (x) => { let b = 0; for (let i = 0; i < o.length; i++) if (Math.abs(o[i][0] - x) < Math.abs(o[b][0] - x)) b = i; return L[b] / (len || 1); } };
}
const CELV = .78, celDur = k => CEL[k].d / CELV + .9; // celebrations run slower than the play so you can take them in
class Stage {
  constructor(cv, still) { this.cv = cv; this.c = cv.getContext('2d'); this.speed = 1; this.cam = 50; this.t = 0; this.fx = []; this.conf = []; this.still = still; this.resize(); if (still) { this.dead = true; return; } this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(cv); this.last = 0; this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop); }
  stop() { cancelAnimationFrame(this.raf); this.ro.disconnect(); this.dead = true; }
  resize() { const q = this.still, d = q ? 1 : Math.min(devicePixelRatio || 1, 2), w = q ? q.w : this.cv.clientWidth, h = q ? q.h : this.cv.clientHeight; if (!w || !h || (this.W === w && this.H === h && this.d === d)) return; this.cv.width = w * d; this.cv.height = h * d; this.W = w; this.H = h; this.d = d; this.view = clamp(w / 11, 38, 62); this.u = w / this.view; this.top = h * .37; this.ky = (h * .57) / 60; this.gh = clamp(h * .148, 40, 72); if (this.P) this.draw(); }
  set(teams) {
    this.T = teams; this.P = [0, 1].map(s => SLOTS.map((_, i) => ({ s, i, x: 50 + (s ? 1 : -1) * (10 + i % 4), y: s ? DEFY[i] ?? 30 : ATT[i][1], z: 0, ph: i * 1.7, face: s ? -1 : 1, v: 0 }))); this.b = { x: 50, y: 30, z: 0, h: null }; this.ev = null; this.cheer = null; this.ref = { x: 52, y: 40, ph: 0 }; this.tj = [{ x: 50, y: -.9 }, { x: 50, y: 60.8 }]; this.fans = null; this.fl = 0; this.refk = { a: '#f49ac1', b: '#1d1a26', s: '#1d1a26', pat: 'plain' };
  }
  skipCel() { if (this.rev && this.ev) { this.et = Math.max(this.et, this.revEnd); return; } if (this.celOn && this.ev) this.et = Math.max(this.et, this.dur - .05); }
  flash(t, side, kind) { this.fx = [{ t, side, kind, a: 0 }]; }
  party(x, y, side) { const k = this.T[side].kit; for (let i = 0; i < 46; i++) this.conf.push({ x, y, z: 2, vx: rnd(-9, 9), vy: rnd(-5, 5), vz: rnd(8, 20), c: pick([k.a, k.b, '#ffc629', '#fff']), l: 1.8 }); }
  dust(x, y, n = 8, c = '#d9e8b4') { for (let i = 0; i < n; i++) this.conf.push({ x, y, z: .4, vx: rnd(-6, 6), vy: rnd(-3, 3), vz: rnd(3, 9), c, l: .7 }); }
  // Before you are asked for a call: everyone up, markers in, and the rest of the defence back onside in a line
  reform(o, done) {
    const rev = o.side ^ +o.fl, d = this.d0 = rev ? -1 : 1, x = rev ? 100 - o.x : o.x, y = o.y, gl = d > 0 ? 100 : 0; this.side = o.side; this.fl = +o.fl; this.A = this.P[o.side]; this.D = this.P[1 - o.side]; this.X = p => rev ? 100 - p : p;
    if (!o.fs && o.kr == null) this.held = null; if (o.kr != null) this.upHold = false; this.line = x; this.dl = o.fs ? clamp(x + d * 14, 0, 100) : Math.abs(gl - x) < 10.5 ? gl : x + d * 10; this.broken = false; this.cheer = null; this.celOn = false; this.refPose = null; this.refAt = null; const pb = o.ptb != null ? this.A[o.ptb] : null; for (const p of this.P.flat()) { p.cap = {}; p.lean = 0; p.rot = 0; }
    this.re = { t: 0, o, d, x, y, pb, done, mk: pb ? [this.D[8], this.D[12]] : [], line: this.D.filter(p => p.i && !(pb && (p.i === 8 || p.i === 12)) && !(o.fs && p.i > 6)) };
  }
  reStep(dt) {
    const r = this.re, { o, d, x, y, pb } = r, t = r.t += dt, held = new Set((this.held || []).map(h => h[0])); if (t > .22) for (const p of this.P.flat()) if (p !== pb && !held.has(p)) { p.pose = null; p.z = 0; p.dazed = false; }
    if (pb) { this.go(pb, 're', t, .2, .55, x, y); if (t < .2) this.put(pb, pb.x, pb.y); if (t > .22) { pb.pose = t > .55 ? 'ptb' : null; pb.dazed = false; pb.z = 0; } if (t > .55) this.loose(x + d * .5, y, .25); else this.b.h = pb; }
    else if (o.kr == null && !o.fs) this.loose(x, y, .25);
    r.mk.forEach((m, i) => { m.aim = [x + d * (1.7 + i * 1.7), y + i * .4]; m.quick = true; m.busy = true; if (t > .5 && Math.hypot(m.x - m.aim[0], m.y - m.aim[1]) < .7) { m.pose = 'ready'; this.put(m, ...m.aim); } });
    if (o.kr != null) { for (const p of this.D) if (p.i) { p.busy = true; const far = (p.x - x) * d, stop = 6 + p.i % 4 * 1.1; p.aim = far > stop ? [x + d * stop, lerp(p.y, y, .25)] : [p.x, p.y]; } if (t > .35 && !r.set) { r.set = 1; this.formed = true; const f = r.done; r.done = null; f?.(); } return; }
    r.line.forEach(p => { p.aim = [clamp(this.dl, 0, 100), clamp(lerp(DEFY[p.i] ?? (p.i === 8 ? 30.5 : 35.5), y, .1), 2, 58)]; p.busy = true; p.quick = true; if (t > 1.6) this.put(p, ...p.aim); }); // straight across the field, no stragglers
    const ok = r.line.every(p => Math.abs(p.x - this.dl) < .6 && Math.abs(p.y - p.aim[1]) < 1.6) && r.mk.every(m => m.pose === 'ready'); if ((ok && t > .6) || t > 6) { if (!r.set) { r.set = 1; this.formed = true; const f = r.done; r.done = null; f?.(); } }
  }
  lastCall() { this.refUp = true; this.bub = 0; }
  loop(ts) {
    if (this.dead) return; this.raf = requestAnimationFrame(this.loop); let dt = Math.min((ts - this.last) / 1000, .05); this.last = ts; if (!this.P || !this.W || this.paused) return;
    this.slow = Math.max(0, (this.slow || 0) - dt); dt *= (this.celOn ? Math.min(this.speed, 1) : this.speed) * (this.slow ? .28 : 1) * (this.held && !this.ev && !(this.re && !this.re.set) ? .1 : 1); this.t += dt; while (dt > 0) { this.update(Math.min(dt, .04)); dt -= .04; } this.tick?.(this.ev ? (this.clk ? seg(this.et, this.clk[0], this.clk[1]) : clamp(this.et / this.dur, 0, 1)) : 1); this.draw(); if (this.afterDraw) { this.afterDraw = 0; this.onPhoto?.(); }
  }
  // ---- choreography. Each play becomes a list of timed cues in seconds.
  // who is wearing what for this play, so a change made while it runs shows from the next one
  wears(p) { return this.on?.[p.s][p.i] || this.T[p.s].xiii[p.i]; }
  play(ev, done) {
    this.on = this.T.map(t => t.xiii.map(({ n, no, gone }) => ({ n, no, gone }))); if (ev.type === 'card') { this.on[ev.hs][ev.who] = ev.off; if (ev.cov) this.on[ev.hs][ev.hole] = ev.cov; } if (ev.type === 'injury' && ev.off) this.on[ev.hs][ev.who] = ev.off;
    ev.set = this.formed; this.formed = false; this.re = null; this.rev = null; this.upHold = !!ev.up; this.ev = ev; this.et = 0; this.done = done; this.held = null; this.celOn = false; this.fans = null; this.prop = null; this.refPose = null; this.refAt = null; this.wob = null; this.flag = null; this.zz = 0; this.wrap = null; this.snapped = false; if (ev.tk !== 6) this.refUp = false; else if (!this.refUp) this.lastCall(); this.clk = null; this.tell = null; this.told = false; this.away = false; this.shown = false; this.cheer = null; this.broken = false; const side = ev.side ?? this.side ?? 0, fl = this.fl = +!!(ev.fl ?? this.fl), rev = side ^ fl, d = this.d0 = rev ? -1 : 1, X = p => rev ? 100 - p : p; this.side = side; this.A = this.P[side]; this.D = this.P[1 - side]; this.X = X;
    const prone = ev.ptb != null ? this.A[ev.ptb] : null; for (const p of this.P.flat()) { p.cap = {}; p.lean = 0; p.rot = 0; if (ev.pk !== 'off') { p.z = 0; p.pose = null; p.dazed = false; } }
    if (prone && ev.pk !== 'off' && !ev.hand && !ev.set) prone.pose = 'down'; this.cues = []; this.ot = {};
    if (ev.big && (ev.type === 'half' || ev.type === 'full')) this.flash(ev.big, null); if (ev.type !== 'half' && ev.type !== 'full' && ev.type !== 'out') for (const p of this.P.flat()) p.hid = false; this.ref.hid = false;
    if (ev.type === 'kickoff') this.planKO(ev, d, X); else if (ev.type === 'goal') this.planGoal(ev, d, X); else if (ev.type === 'out') this.planOut(ev); else if (ev.type === 'half' || ev.type === 'full') this.planIn(ev); else if (ev.type === 'scrum') this.planScrum(ev, d, X); else if (ev.type === 'injury') this.planInjury(ev, d); else if (ev.type === 'hiares' || ev.type === 'binback') this.planBack(ev); else if (ev.type === 'card') this.planCard(ev); else if (ev.type === 'gp') { this.dur = 1.8; this.flash(ev.big, null); this.script = () => this.loose(this.b.x, this.b.y, .3); }
    else if (ev.type === 'pkick') this.planTouch(ev, d, X); else if (ev.type === 'mark') { this.dur = 1; const x1 = X(ev.x1); this.refPose = 'point'; this.script = () => { this.loose(x1, ev.y1, .3); this.line = x1; this.dl = x1 + d * 10; }; } else if (ev.type === 'pen') { this.dur = 1.3; this.refPose = 'sig'; const x1 = X(ev.x1); this.script = t => { this.loose(lerp(X(ev.x0), x1, ease(seg(t, .3, 1.4))), ev.y1, .3); this.line = this.b.x; this.dl = clamp(this.line + d * 10, 0, 100); if (!this.shown) { this.shown = true; this.flash(ev.big, side); } }; }
    else { ev.type === 'kick' ? this.planKick(ev, d, X) : ev.type === 'fg' ? this.planFG(ev, d, X) : this.planRun(ev, d, X); }
  }
  // the commentator only gives the result once it has happened on the field
  tellNow() { if (this.told) return; this.told = true; this.onTell?.(); }
  big() { if (this.ev?.ref) { this.shown = true; return; } if (!this.shown && this.ev.big) { this.shown = true; this.flash(this.ev.big, this.ev.hit != null ? 1 - this.side : this.side, this.ev.hit != null ? 'hit' : ''); } }
  loose(x, y, z) { const b = this.b; b.h = null; b.x = x; b.y = y; b.z = z; }
  // slide a player from wherever he is to a point between two times
  go(p, key, t, t0, t1, x, y, e) { if (t < t0) return false; if (!p.cap[key]) p.cap[key] = [p.x, p.y]; const [a, b] = p.cap[key], u = seg(t, t0, t1), k = e ? e(u) : u; this.put(p, lerp(a, x, k), lerp(b, y, k)); return true; }
  put(p, x, y) { p.ctl = true; p.nx = x; p.ny = y; }
  pass(a, b, u, h = .7) { this.loose(lerp(a[0], b[0], u), lerp(a[1], b[1], u), 1.9 + Math.sin(u * Math.PI) * h); this.b.spin = Math.atan2(b[1] - a[1], (b[0] - a[0]) || 1) * .4; }
  // play-the-ball: tackled man gets up, puts it down, rolls it back with his foot
  ruck(ev, rx, ry, d) {
    const A = this.A, D = this.D, dh = A[ev.dh], pb = ev.ptb != null ? A[ev.ptb] : null, far = Math.hypot(dh.x - rx, dh.y - ry), kr = ev.kr, T = kr ? clamp(far / 12, .18, 1.2) : ev.scrum ? .45 : clamp(Math.max(.62, far / 13), .62, 1.25); this.Truck = T; const roll = T - .2, tap = !kr && (ev.tap || (!pb && !ev.scrum)), mk = kr || ev.scrum || tap ? [] : [D[8], D[12]], pack = ev.scrum ? [...A, ...D].filter(p => p.i >= 7 && p !== dh).map(p => [p, p.x, p.y]) : [];
    this.line = rx; const inGoal = d > 0 ? 100 : 0, off = ev.scrum ? clamp(rx + d * 14, 0, 100) : kr ? rx + d * clamp(D.filter(p => p.i).map(p => (p.x - rx) * d).filter(q => q > 0).sort((a, b) => a - b)[3] ?? 10, 6, 14) : Math.abs(inGoal - rx) < 10.5 ? inGoal : rx + d * 10; this.dl0 = off;
    return t => {
      this.line = rx; if (t < T) this.dl = off; if (t < T + .75) for (const [p, x, y] of pack) { this.put(p, x, y); p.pose = 'bind'; } else for (const [p, x, y] of pack) { if (p.pose === 'bind') p.pose = null; if (t < T + 1) this.put(p, x, y); }
      if (kr) { if (t < T + .05) { this.go(dh, 'kr', t, 0, T, rx, ry); dh.look = d; } if (t < T) this.b.h = dh; return; }
      if (tap) { // tap restart: ball in hand on the mark, foot to it, then play on. No markers, defence back 10.
        if (t < T + .16) this.go(dh, 'dh', t, 0, T - .32, rx - d * .4, ry, ease); if (t < T) { if (t < T - .3) { this.b.h = dh; dh.pose = t > T * .35 ? 'hold' : null; } else { const u = seg(t, T - .3, T); dh.pose = 'tapit'; this.loose(rx + d * .25, ry, u < .5 ? 1.5 - u * 2.6 : .2 + (u - .5) * 2.6); } } return;
      }
      if (ev.scrum) { if (t < T + .1) { this.put(dh, rx - d * 1.9, ry + .7); dh.pose = 'hold'; dh.look = d; } if (t < T) this.b.h = dh; return; }
      if (t < T + .16) this.go(dh, 'dh', t, 0, T - .12, rx - d * 1.9, ry + .2, ease); if (t > T * .5 && t < T + .08) dh.pose = 'crouch';
      mk.forEach((m, i) => { if (!m.busy && t < T + .12) { this.go(m, 'mk', t, 0, T - .1, rx + d * (1.7 + i * 1.7), ry + i * .4, ease); if (t < T + .1 && t > .3) m.pose = 'ready'; } });
      if (t < T) { if (pb && ev.hand) { this.go(pb, 'hb', t, 0, T * .55, rx, ry, ease); pb.pose = (ev.set || t > T * .55) && t < roll ? 'ptb' : null; } else if (pb) { this.put(pb, rx, ry); pb.pose = t < .16 && !ev.set ? 'down' : t < roll ? 'ptb' : null; pb.z = 0; } const u = seg(t, roll, T); this.loose(lerp(rx + d * .5, rx - d * 1.7, u), ry, pb && t < .2 ? .5 : .25); this.b.spin = u * 5; }
    };
  }
  planRun(ev, d, X) {
    const A = this.A, D = this.D, off = ev.pk === 'off', rx = off ? A[ev.dh].x : X(ev.x0), ry = off ? A[ev.dh].y : ev.y0, ex = X(ev.x1), ey = ev.y1, run = A[ev.who], self = ev.who === ev.dh, ch = off || self ? [] : ev.chain || [], n = ch.length + 1;
    const ruck = off ? null : this.ruck(ev, rx, ry, d), T0 = off ? .3 : this.Truck, dirY = Math.sign(ey - ry) || 1, wide = ev.pk === 'spread';
    // catch and release points for each pair of hands
    const yR = wide ? lerp(ry, ey, .86) : self ? ry : lerp(ry, ey, off ? .6 : ev.pk === 'two' ? .78 : .62), dep = wide ? { block: [6, 9.5, 7.5, 7], cutout: [6, 6.5, 8], hands: [5.5, 7, 7.5] }[ev.shape] || [6, 7, 7] : ev.pk === 'two' ? [5.5, ev.shape === 'back' ? 8 : 4] : off ? [2.6] : [4.6];
    const bk = ev.kr ? 0 : 1.7, N = [{ p: A[ev.dh], x: rx - d * bk, y: ry, tc: T0, rx: rx - d * bk, ry, tr: T0 + .06 }]; if (off) { N[0].x = N[0].rx = rx; N[0].tr = .34; }
    [...ch, ev.who].forEach((i, j) => { if (self) return; const f = N.at(-1), y = lerp(ry, yR, ev.shape === 'cutout' && j === n - 1 ? 1 : Math.pow((j + 1) / n, ev.shape === 'cutout' ? 1.25 : 1)), x = rx - d * (dep[j] ?? 7), tc = f.tr + .1 + Math.hypot(x - f.rx, y - f.ry) / 25, last = j === n - 1; N.push({ p: A[i], x, y, tc, rx: last ? x : x + d * (wide ? 2.6 : 2), ry: last ? y : y + dirY * .9, tr: last ? 1e9 : tc + (wide ? .3 : .26) }); });
    const S = N.at(-1), t0 = self ? T0 : S.tc, sx = self ? rx - d * bk : S.x, sy = self ? ry : S.y, mv = (ev.moves || []).map(m => ({ ...m, p: D[m.i] })), smash = ev.hit != null, isTry = ev.type === 'try' || ev.type === 'denied', no = ev.type === 'denied';
    // the line comes up to meet them; find where first contact happens
    const stand = this.dl0 ?? rx + d * 8, meet = clamp(rx + d * (wide ? 4.5 : 3.2), 0, 100), cx = Math.abs(ex - sx) < Math.abs(meet - sx) ? ex : meet;
    const pts = [[sx, sy]], bend = (R() < .5 ? -1 : 1); if (self && ev.kr) pts.push([lerp(rx, ex, .4), lerp(ry, ey, .55) + bend * 1.2]); else if (self && ev.scrum) { pts.push([rx - d * 1, ry + dirY * 3.6]); if ((ex - rx) * d > 5) pts.push([rx + d * 3, ry + dirY * 5.4]); } else if (self) { pts.push([rx - d * .8, ry + dirY * 1.8]); pts.push([lerp(rx, ex, .45), lerp(ry, ey, .7) + bend * .8]); }
    mv.forEach((m, j) => {
      const long = Math.abs(ex - sx) > 24; let mx = j ? lerp(sx, ex, .68) : long || !isTry ? clamp(cx, Math.min(sx, ex) + 1, Math.max(sx, ex) - 1) : lerp(sx, ex, .62); const my = lerp(sy, ey, clamp(Math.abs(mx - sx) / (Math.abs(ex - sx) || 1), 0, 1)), side = my > 52 ? -1 : my < 8 ? 1 : bend * (j ? -1 : 1); m.x = mx = j && Math.abs(ex - sx) > 10 && (mx - mv[0].x) * d < 4 ? clamp(mv[0].x + d * 4, Math.min(sx, ex) + 1, Math.max(sx, ex) - 1) : mx; m.y = my; m.side = side;
      if (m.k === 'step') pts.push([mx - d * 2.2, my - side * 1.7, 1], [mx - d * .3, my + side * 2.1, 1]); else pts.push([mx - d * 1.8, my - side * .3, 1], [mx + d * .4, my + side * .9, 1]);
    });
    if (!mv.length && !self) { const wob = (wide ? 1.2 : 1.6) * bend; pts.push([lerp(sx, ex, .5), clamp(lerp(sy, ey, .42) + wob, 2, 58)]); }
    else if (Math.abs(ex - sx) > 24) pts.push([lerp(mv.at(-1)?.x ?? sx, ex, .55), clamp(lerp(sy, ey, .8) + bend * 2.4, 3, 57)]);
    const endx = smash ? rx + d * clamp(Math.abs(ex - rx) * Math.sign((ex - rx) * d) + 3, 1, 6) : ex; 
    // never double back: put the way-points in order upfield and drop any that clash with beating a defender
    const fwdRun = (endx - sx) * d > .5; if (fwdRun) { const keys = pts.filter(p => p[2]), mid = pts.slice(1).filter(p => (p[2] || keys.every(k => Math.abs(k[0] - p[0]) > 3.5)) && (p[0] - sx) * d > .3 && (endx - p[0]) * d > .3).sort((a, b) => (a[0] - b[0]) * d); pts.length = 1; pts.push(...mid); }
    pts.push([endx, ey]); const C = curve(pts), v = wide ? 12.5 : ev.pk === 'hit' ? 10.5 : 11.5, tR = C.len / v + .12, tE = t0 + tR;
    mv.forEach(m => { m.t = t0 + tR * C.near(m.x); m.fall = m.side; });
    const tk = (ev.def || [7, 9, 6]).filter(i => !mv.some(m => m.i === i) && i !== ev.hit).slice(0, isTry ? 2 : 3).map(i => D[i]), hot = isTry && !!ev.ref, HT = smash ? D[ev.hit] : null, dec = ev.decoy != null && ev.decoy !== ev.who && !ch.includes(ev.decoy) && !off ? A[ev.decoy] : null;
    if (isTry) this.clk = [0, tE]; this.tell = tE + (smash ? .1 : 0); this.end = [ex, ey]; this.dur = tE + (no ? 2 : isTry ? (ev.cel ? 1 + celDur(ev.cel) : 1.75) : smash ? 1.35 : ev.type === 'error' ? .95 : ev.held ? .3 : .5);
    if (ev.type === 'break' && !mv.some(m => m.i === 0) && !tk.includes(D[0])) tk.splice(0, 1, D[0]); const last = isTry && !hot && Math.abs(ex - sx) > 14 && !mv.some(m => m.i === 0) ? D[0] : null, inf = ey < 30 ? 1 : -1, corner = ey < 9 || ey > 51;
    const decN = N[1], old = off ? D.filter(p => p.pose === 'grab') : [];
    this.script = t => {
      if (isTry && ev.cel && t > tE + 1) return this.celebrate(ev, t - tE - 1, run, d);
      if (ruck) ruck(t); else { this.line = rx; if (t < T0) { this.b.h = N[0].p; N[0].p.pose = 'pass'; this.put(N[0].p, rx, ry); old.forEach(p => { this.put(p, p.x, p.y); p.pose = 'grab'; }); } else { [N[0].p, ...old].forEach((p, i) => { this.put(p, p.cap.f ? p.cap.f[0] : (p.cap.f = [p.x, p.y])[0], p.cap.f[1]); p.pose = t > T0 + .25 ? 'down' : p.pose; }); } }
      // defensive line rushes up once the ball is out
      if (t > T0) { const up = clamp((t - T0) * 7.5, 0, 6.6), l = this.dl0 ?? stand; this.dl = off ? this.dl : l - d * Math.min(up, Math.max(0, Math.abs(l - rx) - 2.6)); }
      for (let j = 1; j < N.length; j++) { // arriving onto the ball, then carrying to the pass
        const q = N[j], p = q.p, lead = .62; if (t < q.tc - lead) { p.aim = [q.x - d * 4.5, q.y - dirY * .8]; p.quick = true; } else if (t < q.tc) this.go(p, 'in', t, q.tc - lead, q.tc, q.x, q.y); else if (t < q.tr && q.tr < 1e8) { const u = seg(t, q.tc, q.tr); this.put(p, lerp(q.x, q.rx, u), lerp(q.y, q.ry, u)); this.b.h = p; } if (q.tr < 1e8 && t > q.tr - .1 && t < q.tr + .22) p.pose = 'pass';
      }
      if (!self) for (let j = 0; j < N.length - 1; j++) { const a = N[j], b = N[j + 1]; if (t >= a.tr && t < b.tc) this.pass([a.rx, a.ry], [b.x, b.y], seg(t, a.tr, b.tc), wide && b.tc - a.tr > .8 ? 1.4 : .5); if (j === 0 && t >= a.tr && t < a.tr + .2) a.p.pose = 'pass'; }
      if (dec && decN && t > T0 - .1 && t < tE) { const yy = lerp(decN.ry, N[2]?.y ?? ey, .45); if (!this.go(dec, 'dec', t, decN.tc - .35, decN.tr + .75, rx + d * 4.5, yy)) dec.aim = [rx - d * 5, yy - dirY * 2]; else if (t > decN.tr + .75) { this.put(dec, rx + d * 4.5, yy); } }
      if (ev.sup != null && t > t0) { const q = A[ev.sup]; q.quick = true; q.aim = [run.x - d * 3, run.y + Math.sign(ev.supy - ev.y1 || 1) * 3.2]; }
      if (t < t0) return; const u = seg(t, t0, tE), [x0, y, sl] = C.at(.88 * u + .12 * u * u), x = fwdRun && run.cap.fx != null && (run.cap.fx - x0) * d > 0 ? run.cap.fx : x0; run.cap.fx = x;
      if (t < tE) { this.put(run, x, y); this.b.h = run; run.lean = sl * .22 * (run.i % 2 ? 1 : 1); run.pose = null; this.line = d > 0 ? Math.max(rx, x - d) : Math.min(rx, x - d); if ((x - this.dl) * d > -1) { this.dl = x + d * .5; this.broken = ev.type === 'break' || isTry; if (this.broken && !this.away && (d > 0 ? 100 - x : x) > 14) { this.away = true; this.onAway?.(run.i); } } }
      mv.forEach(m => { // beaten defender
        const p = m.p, k = t - m.t; p.busy = true; if (k < -.55) { if (m.i === 0) p.aim = [m.x + d * 5, m.y]; return; } if (k < 0) { this.go(p, 'mv', t, m.t - .55, m.t, m.x + d * .5, m.y - m.side * (m.k === 'step' ? 1 : -.9)); if (k > -.22) p.pose = 'grab'; }
        if (m.k === 'step') { if (k > -.24 && k < 0) run.pose = 'step'; if (k >= 0) { this.put(p, m.x - d * Math.min(k * 7, 1.8), m.y - m.side * (1 + Math.min(k * 9, 2.2))); p.pose = k < .12 ? 'dive' : 'down'; if (!m.d) { m.d = 1; this.dust(m.x, m.y - m.side, 6); } } }
        else { if (k > -.2 && k < .24) run.pose = 'fend'; if (k >= 0) { const f = Math.min(k / .38, 1); this.put(p, m.x + d * (.6 + f * .8), m.y + m.side * (.9 + f * 3)); p.z = Math.sin(f * Math.PI) * 1.1; p.pose = f < 1 ? 'fly' : 'down'; p.dazed = true; if (!m.d) { m.d = 1; this.shake = .12; } } }
      });
      if (last && this.broken && t < tE) { // the last line of defence: closes in, dives, and misses
        const gap = (last.x - x) * d; last.busy = true; if (last.cap.ms) { const k = t - last.cap.ms[2]; this.put(last, last.cap.ms[0] - d * Math.min(k * 5, 1.6), last.cap.ms[1] + last.cap.ms[3] * Math.min(k * 6, 1.5)); last.pose = k < .3 ? 'dive' : 'down'; }
        else if (gap > 3) last.aim = [x + d * Math.max(2.2, gap * .55), y + bend * .8]; else if (gap > -1 && Math.abs(last.y - y) < 5) { last.cap.ms = [last.x, last.y, t, last.y > y ? 1 : -1]; this.dust(last.x, last.y, 5); } else { last.aim = [x - d * 1.6, y]; last.quick = true; }
      }
      if (hot) { // wrapped up as he goes for the line: these are the only ones that get checked
        const sp = corner ? [[-d * .1, inf * 1.35], [-d * 1.2, inf * .7]] : [[d * 1, .7], [-d * .3, -1.3]];
        tk.forEach((p, i) => { p.busy = true; const w = tE - .85 + i * .1, arr = tE - .36 + i * .08, [a, q] = sp[i] || [-d * 1.5, 1]; if (t < w) { if (t > t0) { p.aim = [x + d * 3.2, y + inf * (1.5 + i * 1.8)]; p.quick = true; } return; } if (t < arr) this.go(p, 'ht', t, w, arr, lerp(x, ex, .6) + a, lerp(y, ey, .6) + q); else this.put(p, Math.min(t, tE) < tE ? x + a : ex + a, clamp((t < tE ? y : ey) + q, .5, 59.5)); if (t > arr - .2) p.pose = t > tE + .1 ? 'down' : 'grab'; if (t > arr && !p.cap.hd) { p.cap.hd = 1; if (!i) { this.shake = .1; this.dust(x, y, 6); } } });
        if (t > tE - .36 && t < tE - .3) run.pose = 'drive';
      }
      if (isTry) {
        if (!hot) tk.forEach((p, i) => { p.busy = true; if (t < t0 + tR * .35) return; p.aim = [x - d * (1.6 + i * 1.7), y + (i ? 2 : -2)]; p.quick = true; if (u > .97 && Math.hypot(p.x - x, p.y - y) < 4.5) p.pose = 'dive'; });
        if (t >= tE - (hot && corner ? .42 : .28)) { const k = seg(t, tE - (hot && corner ? .42 : .28), tE + .06); run.pose = 'dive'; run.z = Math.sin(k * Math.PI) * (hot && corner ? 2.3 : .9); }
        if (t >= tE && no) { this.put(run, ex, ey); this.b.h = run; run.pose = t > tE + .5 ? null : 'down'; run.z = 0; this.refPose = 'sig'; this.big(); return; }
        if (t >= tE) { this.put(run, ex, ey); this.b.h = run; if (!this.shown) { this.party(ex, ey, this.side); this.dust(ex, ey, 10); this.refPose = 'point'; } this.big(); if (t > tE + .55) { run.pose = 'cheer'; this.cheer = this.side; } } return;
      }
      if (smash) { // big shot from a forward
        HT.busy = true; const w = tE - .7; if (t > w && t < tE) { this.go(HT, 'hit', t, w, tE, endx + d * 1.1, ey, q => q * q); if (t > tE - .2) HT.pose = 'grab'; }
        else if (t <= w) { HT.aim = [endx + d * 7, ey]; }
        if (t >= tE + .1) this.snap('hit'); if (t >= tE) { if (!this.shown) { this.big(); this.slow = .5; this.shake = .45; this.star = { x: endx, y: ey, a: 0 }; this.dust(endx, ey, 16, '#fff6e4'); } const k = seg(t, tE, tE + .5), bx = lerp(endx, ex - (ev.type === 'error' ? d * 2 : 0), k); this.put(run, bx, ey); run.z = Math.sin(k * Math.PI) * 2.6; run.pose = k < 1 ? 'fly' : 'down'; run.dazed = true; this.put(HT, lerp(endx + d * 1.1, endx - d * .5, seg(t, tE, tE + .25)), ey + .6); HT.pose = t < tE + .3 ? 'grab' : 'flex'; if (ev.type === 'error') { const e = seg(t, tE, tE + .8); this.loose(lerp(endx, endx + d * 3, e), ey + e * 4, Math.abs(Math.sin(e * 8)) * 3 * (1 - e) + .3); this.b.spin = e * 14; } }
        return;
      }
      if (ev.type === 'error') { const w = tE - .3; if (t > w) { const e = seg(t, w, w + .8), c0 = C.at(.86); this.loose(c0[0] + d * e * 5, c0[1] + e * 2.5, Math.abs(Math.sin(e * 8)) * 2.2 * (1 - e) + .3); this.b.spin = e * 12; run.pose = e < .5 ? 'crouch' : null; const p = tk[0]; if (p) { p.busy = true; this.go(p, 'dv', t, w + .15, w + .8, c0[0] + d * 5, c0[1] + 2.5); if (e > .75) p.pose = 'dive'; } } return; }
      if (ev.type === 'break' && tk[0] === D[0] && this.broken) { D[0].busy = true; D[0].quick = true; D[0].aim = [clamp(x + d * Math.min((ex - x) * d + 1.4, Math.max(6, (D[0].x - x) * d)), 1, 99), lerp(y, ey, .7)]; D[0].look = -d; } // holds his ground, gives a little, then meets him front on
      // ordinary tackle: two or three hit him, he drives, down they go
      const spots = [[d * 1.15, .1], [d * .2, -1.25], [-d * .9, .9]];
      tk.forEach((p, i) => { p.busy = true; const w = tE - .62 + i * .13, arr = tE - .2 + i * .1, tx = lerp(x, ex, .75) + spots[i][0], ty = lerp(y, ey, .75) + spots[i][1]; if (t < w) return; if (t < arr) this.go(p, 'tk', t, w, arr, tx, ty); else { this.put(p, ex + spots[i][0], ey + spots[i][1]); if (!p.cap.d) { p.cap.d = 1; if (!i) { this.shake = .07; this.dust(ex, ey, 5); } } } if (t > arr - .18) p.pose = 'grab'; });
      if (t > tE - .2 && t < tE) run.pose = 'drive';
      if (t >= tE) { this.put(run, ex, ey); this.b.h = run; if (ev.held) { run.pose = 'fend'; return; } const k = t - tE; run.pose = k > .1 ? 'down' : 'drive'; tk.forEach((p, i) => { if (i < 2 && k > .14) p.pose = 'down'; }); }
    };
    if (ev.ref) this.upstairs(ev, tE, run, tk);
  }
  // Too close to call: hold the result, show it again twice in slow motion, then the decision
  upstairs(ev, tE, man, pair = []) {
    const play = this.script, d = this.d0, lead = .8, one = 1.9, cu = 2.8, RV = lead + one + cu + 3.5, back = .62; this.dur += RV; this.tell += RV - 1.8; this.revEnd = tE + RV; let n = -1;
    this.script = t => {
      if (t < tE) return play(t); if (t >= tE + RV) { if (this.rev) { this.rev = null; this.ref.hid = false; for (const p of this.P.flat()) p.hid = false; } return play(t - RV); }
      const a = t - tE, b = a - lead - one, k = a < lead ? -1 : b < 0 ? 0 : b < cu ? 1 : 2, u = k ? 1 : Math.min(1, (a - lead) / (one * .82)); if (!this.rev) { this.onRef?.(ev); this.refAt = [this.X(96), clamp(ev.y1, 12, 48)]; }
      if (k !== n) { n = k; man.cap.fx = null; if (k >= 0) this.wipe = .22; } this.refPose = 'sig'; this.rev = { why: ev.ref, n: k, a, b: b - cu, v: clamp((a - lead - one) / 2.1, 0, 1), ok: ev.type === 'try', s: man.s, m: man.i * 3 + man.s, flip: (ev.y1 - 30) * this.fwd(man.s) * (this.camera === 'end' ? this.fwd(0) * this.fwd(man.s) : 1) > 0 }; play(tE - .001 - back * (1 - u));
      man.pose = 'dive'; const near = this.P.flat().filter(p => p !== man).map(p => [Math.hypot(p.x - man.x, p.y - man.y) + (pair.includes(p) ? -90 + pair.indexOf(p) : p.s === man.s ? 9 : 0), p]).sort((a, b) => a[0] - b[0]), F = this.fwd(0), mx = man.nx ?? man.x, my = man.ny ?? man.y; this.ref.hid = true;
      near.forEach(([q, p], j) => { const g = p.pose; if (j < 2) { const sg = j ? -1 : 1; const o = Math.max(0, 1 - u * 1.9) * (k < 0 ? 0 : 1); this.put(p, ...(this.end3 ? [mx + F * (1.5 + o * 2), clamp(my + sg * (1.7 + o * 3), .6, 59.4)] : [mx + sg * 1.5 - d * .6 + d * o * 4, Math.max(.4, my - 1.5 - o * 1.5)])); p.pose = 'grab'; p.hid = false; } else { this.put(p, p.x, p.y); p.pose = g; p.hid = Math.hypot(p.x - mx, p.y - my) < 7; } }); this.focus = [man.nx ?? man.x, man.ny ?? man.y]; this.zoomTo = k < 0 ? 1.5 : 2.3;
    };
  }
  // The last angle: a tight shot of whatever decided it. It always matches the call.
  closeUp(W, H0, q) {
    const c = this.c, k = Math.max(W / 390, H0 / 270), ok = q.ok, v = q.v, t = this.t, A = this.T[q.s].kit, D = this.T[1 - q.s].kit, E = x => 1 - (1 - clamp(x, 0, 1)) ** 2.4, s2 = (a, b) => E((v - a) / (b - a)), BOOT = '#2b2a3a';
    c.save(); c.beginPath(); c.rect(0, 0, W, H0); c.clip(); c.translate(W / 2, H0); c.scale(k * (1 + v * .06), k * (1 + v * .06)); if (q.flip) c.scale(-1, 1); c.translate(-195, -270); c.lineJoin = c.lineCap = 'round';
    const limb = (p, w, col) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.strokeStyle = INK; c.lineWidth = w + 9; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
    const shape = (f, col, w = 4.5) => { c.beginPath(); f(); c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = w; c.stroke(); };
    const arm = (p, kit) => { const [a, b] = p, m = [lerp(a[0], b[0], .42), lerp(a[1], b[1], .42)]; limb(p, 30, SKIN); limb([a, m], 40, kit.a); limb([[lerp(a[0], b[0], .4), lerp(a[1], b[1], .4)], [lerp(a[0], b[0], .44), lerp(a[1], b[1], .44)]], 40, kit.b); };
    const hand = (x, y, a, open = 1) => { c.save(); c.translate(x, y); c.rotate(a); for (let i = 0; i < 4; i++) { const r = (i - 1.5) * .3 * open; c.save(); c.rotate(r); c.beginPath(); c.moveTo(10, 0); c.lineTo(36 - Math.abs(i - 1.5) * 4, 0); c.strokeStyle = INK; c.lineWidth = 17; c.stroke(); c.strokeStyle = SKIN; c.lineWidth = 10; c.stroke(); c.restore(); } shape(() => c.ellipse(0, 0, 21, 19, 0, 0, 7), SKIN); c.restore(); };
    const shadow = (x, y, w) => { c.fillStyle = 'rgba(15,40,20,.34)'; c.beginPath(); c.ellipse(x, y, w, w * .2, 0, 0, 7); c.fill(); }, puff = (x, y, a, col) => { if (a <= .12 || a >= 1) return; c.fillStyle = col; c.globalAlpha = 1 - a; for (let i = 0; i < 9; i++) { const g = Math.PI * (i + .5) / 9; c.beginPath(); c.arc(x - Math.cos(g) * (18 + a * 52), y - Math.sin(g) * a * 40, 6 - a * 4, 0, 7); c.fill(); } c.globalAlpha = 1; };
    // blurry crowd
    c.fillStyle = this.night ? '#1c2450' : '#56688f'; c.fillRect(-400, -400, 1200, 700); for (let i = 0; i < 90; i++) { c.fillStyle = [A.a, D.a, '#fff6e4', A.b, '#ffc629'][(i * 7) % 5]; c.globalAlpha = .4; c.beginPath(); c.arc(-60 + (i * 53) % 520, 4 + (i * 31) % 92, 11, 0, 7); c.fill(); } c.globalAlpha = 1;
    if (q.why === 'touch') {
      // sideline on the left, goal line across, corner post where they meet
      const side = y => 128 - (y - 96) * .36; c.fillStyle = '#4eae4c'; c.fillRect(-400, 96, 1200, 400); c.fillStyle = '#3d8f45'; c.beginPath(); c.moveTo(-400, 96); c.lineTo(side(96), 96); c.lineTo(side(330), 330); c.lineTo(-400, 330); c.fill(); c.fillStyle = A.a; c.globalAlpha = .35; c.beginPath(); c.moveTo(side(96), 96); c.lineTo(800, 96); c.lineTo(800, 172); c.lineTo(side(172), 172); c.fill(); c.globalAlpha = 1;
      c.fillStyle = '#fff'; c.fillRect(side(176) - 8, 170, 800, 11); c.beginPath(); c.moveTo(side(96) - 5, 96); c.lineTo(side(96) + 5, 96); c.lineTo(side(330) + 24, 330); c.lineTo(side(330) - 24, 330); c.fill();
      limb([[side(176), 174], [side(176) + (ok ? 0 : s2(.5, .7) * 3), 84]], 11, '#e8432e');
      const bd = ok ? s2(.2, .62) : s2(.45, 1) * .55, bx = lerp(258, 290, bd), by = lerp(78, 141, bd), fd = ok ? s2(.1, .7) * .45 : s2(.15, .55), fy = lerp(150, 219, fd), fx = ok ? lerp(150, 128, fd) : lerp(150, side(219) + 4, fd);
      shadow(bx, 158, 44 - (1 - bd) * 12); shadow(ok ? fx - 4 : fx, ok ? 222 : 228, 36 - (1 - fd) * 10);
      limb([[196, 84], [lerp(168, 150, fd), lerp(112, 140, fd)], [fx + 12, fy - 16]], 24, SKIN); limb([[lerp(168, 156, fd), lerp(118, 150, fd)], [fx + 12, fy - 16]], 24, A.a); limb([[200, 82], [lerp(178, 168, fd), lerp(102, 116, fd)]], 36, A.s === A.a ? '#ffffff' : '#ffffff');
      c.save(); c.translate(fx, fy); c.rotate(ok ? .5 : .5 * (1 - fd)); shape(() => { c.moveTo(18, -14); c.quadraticCurveTo(-4, -16, -30, -2); c.quadraticCurveTo(-38, 8, -26, 9); c.lineTo(20, 9); c.quadraticCurveTo(27, -4, 18, -14); }, BOOT); c.fillStyle = '#fff'; for (const i of [-22, -8, 6, 17]) c.fillRect(i, 9, 5, 5); c.restore();
      shape(() => c.roundRect(182, 40, 92, 58, 24), A.a, 5); c.fillStyle = A.b; c.fillRect(214, 43, 15, 52); arm([[250, 66], [bx - 22, by - 24]], A); ball(c, bx, by, 27, .25); hand(bx - 16, by - 19, .7);
      if (!ok) puff(fx, 222, (v - .55) / .4, '#ffffff'); else puff(bx, 160, (v - .6) / .4, '#6fc665');
    } else {
      const g = 196; c.fillStyle = '#4eae4c'; c.fillRect(-400, g - 22, 1200, 400); c.fillStyle = '#58b853'; c.fillRect(-400, g + 18, 1200, 30); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(46, g - 22); c.lineTo(70, g - 22); c.lineTo(52, 330); c.lineTo(6, 330); c.fill();
      const held = q.why === 'held', dn = s2(.08, .6), loose = !held && !ok ? s2(.5, .95) : 0, rest = held && !ok ? g - 51 : g - 23; let bx = lerp(168, 214, dn), by = lerp(70, rest, dn); const hx = bx, hy = by; if (loose) { bx += loose * 78; by = lerp(g - 46, g - 23, loose ** 2) - Math.sin(loose * 3.14) * 16; }
      const hhy = loose || (!held && !ok) ? Math.min(hy, g - 46) : hy; shadow(bx, g + 3, 52);
      // his head and shoulder behind the arm
      shape(() => c.roundRect(-46, 62 + dn * 26, 118, 96, 36), A.a, 5); c.fillStyle = A.b; c.fillRect(6, 66 + dn * 26, 17, 88); const yy = 66 + dn * 22; shape(() => c.arc(104, yy, 42, 0, 7), SKIN, 5); shape(() => { c.arc(104, yy, 42, 3.05, 6.0); c.quadraticCurveTo(104, yy - 24, 62, yy + 4); }, HAIR[q.m % 5], 4.5); c.fillStyle = '#fff'; c.beginPath(); c.arc(126, yy + 2, 11, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = INK; c.beginPath(); c.arc(130, yy + 5, 5, 0, 7); c.fill(); c.lineWidth = 4; c.beginPath(); c.arc(122, yy + 24, 8, .2, 2.6); c.stroke();
      if (held && !ok) { // the defender's hand is flat on the grass, palm up, and the ball is sitting on it
        const r = s2(.15, .55), X = lerp(330, 222, r); arm([[440, g - 26], [X + 14, g - 8]], D); hand(X, g - 9, Math.PI + .02, .35); }
      arm([[58, 112 + dn * 26], [hx - 36, hhy - 12]], A); ball(c, bx, by, 31, loose ? .1 + loose * 2.4 : .1);
      if (held && ok) { const r = s2(.25, .8), X = lerp(350, 284, r); arm([[440, g - 62], [X + 12, g - 24]], D); hand(X, g - 20, Math.PI - .1, .6); }
      if (!held) { const r = s2(.2, .52), X = ok ? 120 : 138, Y = ok ? hhy - 42 : hhy - 38; arm([[lerp(330, 292, r), 14], [lerp(260, X + 24, r), lerp(40, Y, r)]], D); hand(lerp(244, X + 8, r), lerp(46, Y + 10, r), 2.5, .8); }
      hand(hx - 24, hhy - 14 + (loose ? 6 : 0), loose ? .1 : .45, loose ? 1.25 : 1);
      if (held && !ok) { c.fillStyle = 'rgba(29,26,38,.0)'; } c.strokeStyle = '#3d9a42'; c.lineWidth = 3.5; for (let i = 0; i < 64; i++) { const x = -60 + i * 8.4, near = Math.abs(x - bx) < 40 && by > g - 28; c.beginPath(); c.moveTo(x, g + 7); c.lineTo(x + (near ? (x < bx ? -7 : 7) : (i % 3 - 1) * 3), g + 7 - (near ? 4 : 11 + i * 7 % 6)); c.stroke(); }
      if (ok) puff(bx, g, (v - .6) / .38, '#8ed97f');
    }
    c.restore();
  }
  // Up to the big screen at the ground for the decision
  bigScreen(W, H, q) {
    const c = this.c, b = q.b, t = this.t, k = Math.max(W / 390, H / 340), e = clamp(b / 1, 0, 1), pan = e * e * (3 - 2 * e), on = b > 1.7, A = this.T[q.s].kit, D = this.T[1 - q.s].kit;
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.translate(W / 2, H / 2); const z = 1 + .05 * clamp((b - 1) / 2.2, 0, 1); c.scale(k * z, k * z); c.translate(-195, -170 - (1 - pan) * 250); c.lineJoin = 'round';
    // under the roof: girders, lights, the back of the stand
    let g = c.createLinearGradient(0, -60, 0, 260); g.addColorStop(0, '#0d0e1c'); g.addColorStop(1, '#23263f'); c.fillStyle = g; c.fillRect(-300, -200, 1000, 900); c.strokeStyle = '#31355a'; c.lineWidth = 6; for (let i = -3; i < 9; i++) { c.beginPath(); c.moveTo(i * 70 - 30, -60); c.lineTo(i * 62 + 10, 60); c.stroke(); } c.lineWidth = 9; c.beginPath(); c.moveTo(-300, 30); c.lineTo(700, 44); c.stroke();
    for (const [x, y] of [[-18, 92], [18, 74], [372, 76], [408, 96]]) { g = c.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, '#fffdf0'); g.addColorStop(.22, 'rgba(255,250,215,.9)'); g.addColorStop(1, 'rgba(255,250,215,0)'); c.fillStyle = g; c.fillRect(x - 26, y - 26, 52, 52); }
    const led = (s, col, x, y, w, h) => { // text made of little lamps
      const key = s + w, M = this.leds ??= {}; if (!M[key]) { const o = document.createElement('canvas'), nx = o.width = Math.round(w / 2.6), ny = o.height = Math.round(h / 2.6), p = o.getContext('2d', { willReadFrequently: true }); let f = ny * 1.06; p.font = `italic 900 ${f}px Georgia,"Times New Roman",serif`; const m = p.measureText(s).width; if (m > nx * .92) f *= nx * .92 / m; p.font = `italic 900 ${f}px Georgia,"Times New Roman",serif`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillStyle = '#fff'; p.fillText(s, nx / 2, ny * .54); p.strokeStyle = '#fff'; p.lineJoin = 'round'; p.lineWidth = Math.max(1.6, f * .07); p.strokeText(s, nx / 2, ny * .54); const a = p.getImageData(0, 0, nx, ny).data, L = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (a[(j * nx + i) * 4 + 3] > 120) L.push([i, j]); M[key] = L; o.width = o.height = 0; }
      c.beginPath(); for (const [i, j] of M[key]) c.rect(x + i * 2.6, y + j * 2.6, 2.6, 2.6); c.save(); c.globalAlpha = .55; c.fillStyle = col; c.fill(); c.restore(); c.beginPath(); for (const [i, j] of M[key]) c.rect(x + i * 2.6 + .25, y + j * 2.6 + .25, 2.1, 2.1); c.fillStyle = col; c.fill(); };
    // the screen
    const X = 50, Y = 66, w = 290, h = 168; if (on) { g = c.createRadialGradient(195, 165, 40, 195, 165, 260); g.addColorStop(0, q.card === 1 ? 'rgba(255,200,60,.34)' : q.ok ? 'rgba(70,255,140,.34)' : 'rgba(255,70,60,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-120, -100, 640, 520); }
    c.fillStyle = '#15172b'; c.strokeStyle = INK; c.lineWidth = 5; for (const x of [X + 38, X + w - 62]) { c.fillRect(x, Y + h, 24, 90); c.strokeRect(x, Y + h, 24, 90); } c.beginPath(); c.roundRect(X - 13, Y - 13, w + 26, h + 26, 8); c.fillStyle = '#3a3f63'; c.fill(); c.stroke(); c.fillStyle = '#05060d'; c.fillRect(X, Y, w, h);
    c.fillStyle = '#e8432e'; c.fillRect(X + 8, Y + 8, w - 16, 34); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '24px "Lilita One",sans-serif'; c.fillText('BIG KEV’S TYRES', 195, Y + 26.5);
    if (!on) { if (Math.sin(t * 8) > -.35) led('DECISION', '#ffc629', X + 14, Y + 66, w - 28, 62); } else if (b - 1.7 > .5 || Math.sin(b * 55) > -.2) led(q.card ? ['SIN BIN', 'SENT OFF'][q.card - 1] : q.ok ? 'TRY' : 'NO TRY', q.card === 1 ? '#ffc629' : q.ok ? '#3dff8a' : '#ff4b3e', X + 8, Y + 54, w - 16, 102);
    c.fillStyle = 'rgba(0,0,0,.1)'; for (let y = Y; y < Y + h; y += 5.2) c.fillRect(X, y, w, 1.1);
    // signs on the stand, then the crowd underneath
    c.save(); c.translate(-40, 176); c.rotate(-.05); c.fillStyle = '#1f7f8c'; c.fillRect(-120, 0, 190, 40); c.restore(); c.fillStyle = '#ffc629'; c.fillRect(356, 176, 220, 34); c.fillStyle = INK; c.font = '20px "Lilita One",sans-serif'; c.textAlign = 'left'; c.fillText('HOT CHIPS', 364, 194); c.fillStyle = '#4a4f78'; c.fillRect(-300, 262, 1000, 9);
    const cols = [A.a, A.b, D.a, D.b, '#fff6e4', '#39405e', '#8d93b0']; for (let r = 0; r < 15; r++) for (let i = -4; i < 25; i++) { const n = ((i + 9) * 73 + r * 131) % 97, s = 9 + r * .5, x = i * 19 + (r % 2) * 9.5 - 12 + n % 5, mine = n % 7 < 2 || (n % 7 > 3 && n % 2), up = on && (q.ok ? mine : n % 7 === 2 || n % 7 === 3), y = 282 + r * 29 - (up ? Math.abs(Math.sin(t * 8 + n)) * 9 : 0); c.fillStyle = cols[n % 7]; c.fillRect(x - s, y, s * 2, 32); c.fillStyle = SKIN; c.beginPath(); c.arc(x, y - s * .45, s * .68, 0, 7); c.fill(); c.fillStyle = HAIR[n % 5]; c.beginPath(); c.arc(x, y - s * .62, s * .7, 3.1, 6.3); c.fill(); if (up) { c.strokeStyle = SKIN; c.lineWidth = 5; c.beginPath(); c.moveTo(x - s, y + 4); c.lineTo(x - s * 1.25, y - s * 1.9); c.moveTo(x + s, y + 4); c.lineTo(x + s * 1.25, y - s * 1.9); c.stroke(); } } c.globalAlpha = 1;
    c.fillStyle = 'rgba(10,11,34,.42)'; c.fillRect(-300, 271, 1000, 700);
    if (on) for (let i = 0; i < 5; i++) { const n = Math.floor(t * 7) * 31 + i * 57; if (n % 3) continue; c.fillStyle = '#fff'; c.beginPath(); c.arc(n % 390, 276 + n * 7 % 70, 4, 0, 7); c.fill(); }
    c.restore();
  }
  planKick(ev, d, X) {
    const go = ev.try || ev.deny, A = this.A, D = this.D, rx = X(ev.x0), ry = ev.y0, ruck = this.ruck(ev, rx, ry, d), T0 = this.Truck, K = A[ev.who], k = ev.kind, back = k === 'chip' ? 5 : k === 'grubber' ? 6 : k === 'bomb' ? 9 : 11, ks = ry > 30 ? -1 : 1, kx = rx - d * back, ky = ry + ks * 5, tc = T0 + .1 + Math.hypot(back, 5) / 22, tk = tc + .42;
    const own = go || ev.keep, C = own ? A[ev.to] : D[ev.fc ?? 0], lx = X(own ? ev.land ?? ev.x1 : Math.min(ev.x1, 104)), ly = ev.y1, dist = Math.hypot(lx - kx, ly - ky), tl = tk + (k === 'bomb' ? 2 : k === 'grubber' ? dist / 21 : k === 'chip' ? 1.15 : clamp(dist / 32, 1, 1.7)), fx = X(ev.x1), tE = tl + (go ? Math.abs(fx - lx) / 10 + .15 : ev.keep || ev.ret ? Math.max(.4, Math.abs((ev.ret || Math.abs(fx - lx))) / 9) : .5), rxE = own ? fx : lx - d * (ev.ret || 0);
    const chase = A.filter(p => [1, 2, 3, 4, 10, 11, 0].includes(p.i) && !this.wears(p).gone && p !== K && p !== C && p.i !== ev.ptb).sort((a, b) => Math.abs(a.y - ly) - Math.abs(b.y - ly)).slice(0, 3), cov = D.filter(p => [1, 4, 0, 2, 3].includes(p.i) && p !== C).sort((a, b) => Math.abs(a.y - ly) - Math.abs(b.y - ly)).slice(0, 2); if (go) this.clk = [0, tE]; this.tell = ev.drop ? tl + .3 : tE; this.end = [fx, ly]; this.dur = tE + (go ? (ev.cel ? 1 + celDur(ev.cel) : 1.6) : .45);
    this.script = t => {
      if (go && ev.cel && t > tE + 1) return this.celebrate(ev, t - tE - 1, C, d);
      ruck(t); if (t < T0) { K.aim = [kx, ky]; K.quick = true; } if (t >= T0 && t < T0 + .2) A[ev.dh].pose = 'pass';
      if (t > T0) { this.dl = this.dl0 - d * clamp((t - T0) * 7, 0, 7); if (t > tk) { const u = seg(t, tk, tl); this.dl = lerp(this.dl0 - d * 4, lx, u * .8); this.line = lerp(rx, lx - d * 6, u * .85); } }
      if (t >= T0 && t < tc) { if (!K.cap.k) K.cap.k = [K.x, K.y]; this.go(K, 'gk', t, T0, tc, kx, ky); this.pass([rx - d * 1.7, ry], [kx, ky], seg(t, T0, tc)); }
      if (t >= tc && t < tk) { this.put(K, kx + d * seg(t, tc, tk) * 1.8, ky); this.b.h = K; if (t > tk - .12) K.pose = 'kick'; } if (t >= tk && t < tk + .25) { K.pose = 'kick'; this.put(K, kx + d * 1.8, ky); }
      if (t >= tk && t < tl) { const u = seg(t, tk, tl), x = lerp(kx + d * 2, lx, u), y = lerp(ky, ly, u); this.loose(x, y, k === 'grubber' ? Math.abs(Math.sin(u * dist * .35)) * 1.2 + .3 : .8 + Math.sin(u * Math.PI) * (k === 'bomb' ? 22 : k === 'chip' ? 8 : 10) + (own || ev.catch) * u * 1.2); this.b.spin = t * (k === 'bomb' ? 9 : 14); }
      if (t > tk - .1) { chase.forEach((p, i) => { p.quick = true; p.aim = [lx - d * ((ev.up && k !== 'bomb' ? 5.5 : 1.5) + i * 1.3), ly + (i - 1) * (ev.up ? 3.6 : 2.4)]; }); cov.forEach((p, i) => { p.quick = true; p.aim = [lx + d * (1 + i), ly + (i ? 2.5 : -2.5)]; }); if (t < tl) { if (!this.go(C, 'c', t, Math.max(tk, tl - 1.7), tl, lx, ly)) C.aim = [lx + (own ? -d * 14 : d * 3), ly]; } }
      if (k === 'bomb' && t > tl - .35 && t < tl + .25) { const z = Math.sin(seg(t, tl - .35, tl + .25) * Math.PI); C.z = z * 3; C.pose = 'leap'; const o = own ? cov[0] : chase[0]; if (o) { this.put(o, lx + (own ? d : -d) * 1.3, ly + .4); o.z = z * 2.3; o.pose = 'leap'; } }
      if (k === 'touch' && t >= tl) { this.loose(lx + d * seg(t, tl, tE) * 3, ly + Math.sign(ly - 30) * seg(t, tl, tE) * 3, .4); this.big(); this.flag = ly < 30 ? 0 : 1; C.aim = [lx, ly < 30 ? 3 : 57]; return; }
      if (t >= tl) {
        if (ev.drop) { const e = seg(t, tl, tl + .75); this.put(C, lx, ly); C.look = -d; C.pose = e < .3 ? 'leap' : e < 1 ? 'crouch' : null; this.loose(lx - d * e * 3.5, ly + e * 1.8, (1 - e) * 2 + Math.abs(Math.sin(e * 7)) * 1.4 * (1 - e) + .3); this.b.spin = e * 12; if (e > .2) this.big(); return; }
        const u = seg(t, tl, tE), wob = Math.sin(u * 5) * (ev.ret > 5 ? 2 : .5); this.put(C, lerp(lx, rxE, u), clamp(ly + (go ? 0 : wob * (1 - u)), 2, 58)); this.b.h = C; if (k !== 'bomb' || t > tl + .25) { C.z = 0; C.pose = null; }
        if (go) { if (t > tE - .25) { C.pose = 'dive'; C.z = Math.sin(seg(t, tE - .25, tE + .08) * Math.PI) * .9; } if (t >= tE && ev.deny) { this.put(C, fx, ly); C.pose = t > tE + .5 ? null : 'down'; C.z = 0; this.refPose = 'sig'; this.big(); return; } if (t >= tE) { if (!this.shown) { this.party(fx, ly, this.side); this.dust(fx, ly, 10); } this.big(); if (t > tE + .5) { C.pose = 'cheer'; this.cheer = this.side; } } return; }
        const g = own ? cov : chase; if (!ev.up) g.slice(0, 2).forEach((p, i) => { p.aim = [this.C0(C) + (own ? d : -d) * (1.2 - i * 1.6), ly + (i ? 1.2 : 0)]; if (t > tE - .15 && Math.hypot(p.x - C.x, p.y - C.y) < 3.4) p.pose = t > tE + .12 ? 'down' : 'grab'; }); if (ev.up) { C.pose = 'hold'; C.look = -d; } else if (t >= tE + .06) { C.pose = 'down'; this.big(); }
      }
    };
    if (ev.ref) this.upstairs(ev, tE, C);
  }
  // a player takes a knee, the doctor and trainer check on him, then he walks off between them to applause
  planInjury(ev, d) {
    const p = this.P[ev.hs][ev.who], x = clamp(p.x, 6, 94), y = clamp(p.y, 14, 40), up = 2.5; this.dur = 5.4; const kit = { a: '#ffffff', b: '#1f7f8c', s: '#1c3f66', pat: 'sash' }; this.line = x - d * 3; this.dl = x + d * 9;
    this.fans = [0, 1].map(i => ({ x: x + 6 + i * 3, y: -2, tx: x + (i ? 1.8 : -1.8), ty: y - .5, t: .1 + i * .12, ph: i, n: i * 3 + 1, face: 1, k: kit, medic: 1, v: 19 }));
    this.script = t => { this.focus = [x, lerp(y, y * .6, seg(t, up, this.dur))]; this.zoomTo = 1.3; this.loose(x + 3.5, y + 2.6, .3); const w = Math.max(0, t - up - .2) * 4.6, py = y - w;
      if (t < up) { this.put(p, x, y); p.pose = ev.hia ? 'sore' : 'crouch'; } else { this.put(p, x, py); p.pose = null; this.fans.forEach((f, i) => { f.tx = x + (i ? 1.8 : -1.8); f.ty = py - .3; f.walk = 1; f.v = 6; }); }
      for (const q of this.P.flat()) if (q !== p) { const dx = q.x - x, dy = q.y - y, m = Math.hypot(dx, dy) || 1, R0 = q.s === ev.hs ? 7 : 11; if (m < R0 + 6 || (Math.abs(dx) < 4 && q.y < y)) q.aim = [x + (Math.sign(dx) || 1) * Math.max(4.5, Math.abs(dx) / m * R0), y + clamp(dy / m * R0, -5, 5)]; else this.put(q, q.x, q.y); if (m < 14) q.look = Math.sign(x - q.x) || 1; if (t > up + .3 && m < 16) q.pose = 'clap'; } };
  }
  // The ref calls him over, up to the big screen for the verdict, then the long walk
  planCard(ev) {
    const p = this.P[ev.hs][ev.who], x = clamp(p.x, 8, 92), y = clamp(p.y, 16, 40), t1 = 1.9, t2 = t1 + 3.4, bx = this.b.x, by = this.b.y; this.dur = t2 + 3.6; this.tell = t1 + 1.9; this.revEnd = t2; this.refAt = [x, y + 3.2]; this.line = x; this.dl = x + this.d0 * 10; let fixed = 0;
    this.script = t => {
      this.loose(bx, by, .3); this.focus = [x, lerp(y, y * .55, seg(t, t2 + .5, this.dur))]; this.zoomTo = 1.5; this.refPose = t < .8 ? 'point' : ev.red ? 'sig' : 'cheer';
      if (t >= t1 && t < t2) { if (!this.rev) this.wipe = .22; this.rev = { n: 2, card: ev.red ? 2 : 1, b: t - t1, ok: false, s: ev.hs }; } else if (this.rev) { this.rev = null; this.wipe = .22; this.flash(ev.red ? 'Sent off!' : 'Sin bin!', null, 'hit'); }
      if (t < t2 + .7) { if (t < t1) this.go(p, 'to', t, 0, .7, x, y); else this.put(p, x, y); p.pose = t > .7 ? 'proud' : null; p.look = this.fwd(ev.hs); } else { this.put(p, x, Math.max(-2, y - (t - t2 - .7) * 7)); p.pose = null; if (p.y < -1.4) p.hid = true; }
      for (const q of this.P.flat()) if (q !== p) { const dx = q.x - x, dy = q.y - y, m = Math.hypot(dx, dy) || 1; const F = this.fwd(0), cam = this.end3 && (x - q.x) * F > 0 && (x - q.x) * F < 17 && Math.abs(dy) < 6; if (cam) { q.aim = [q.x, y + (Math.sign(dy) || 1) * 7.5]; q.quick = true; } else if (m < 7 || (t > t2 && Math.abs(dx) < 3 && q.y < y)) q.aim = [x + (Math.sign(dx) || 1) * Math.max(4.5, Math.abs(dx)), y + clamp(dy, -6, 6)]; else this.put(q, q.x, q.y); if (m < 16) { q.look = Math.sign(x - q.x) || 1; if (t > .9 && q.s === ev.hs) q.pose = 'proud'; } }
      if (t >= this.dur && !fixed) { fixed = 1; if (ev.cov) { const c = this.P[ev.hs][ev.hole]; p.x = c.x; p.y = c.y; } p.hid = false; this.on = null; }
    };
  }
  // HIA result: cleared players jog back on
  planBack(ev) {
    this.dur = ev.on ? 2.9 : 2; const p = this.P[ev.hs][ev.who], x = p.x, y = clamp(p.y, 8, 40), bx = this.b.x, by = this.b.y; if (ev.hole != null && ev.hole !== ev.who) { const c = this.P[ev.hs][ev.hole]; c.x = p.x; c.y = clamp(p.y + 4, 4, 56); } if (ev.on) { p.x = clamp(x, 8, 92); p.y = -1; }
    this.script = t => { this.loose(bx, by, .3); if (!this.shown) { this.shown = true; this.flash(ev.big, null); } for (const q of this.P.flat()) if (q !== p || !ev.on) { this.put(q, q.x, q.y); if (ev.on && q.s === ev.hs && t > .3) q.pose = 'clap'; } if (ev.on) this.go(p, 'on', t, 0, 2.6, x, y); };
  }
  // Ask the app for a photo once, at the best moment
  snap(kind) { if (!this.snapped) { this.snapped = true; this.wantSnap = kind; } }
  photo(w = 640) { const o = document.createElement('canvas'), q = w / this.cv.width; o.width = w; o.height = Math.round(this.cv.height * q); o.getContext('2d').drawImage(this.cv, 0, 0, o.width, o.height); try { const u = o.toDataURL('image/jpeg', .8); o.width = o.height = 0; return u; } catch { return null; } }
  // Play a celebration on its own, for the home screen list and for newspaper photos
  preview(kind, i, side = 0) { const d = side ? -1 : 1; this.play({ type: 'gp', side, fl: 0, x0: 96, y0: 26 }, () => { }); const S = this.P[side][i]; S.x = this.X(102); S.y = 26; this.end = [S.x, 26]; const ev = { cel: kind, y1: 26 }; this.dur = celDur(kind); this.fx = []; this.script = t => this.celebrate(ev, t, S, d); }
  celebrate(ev, k, S, d) {
    k *= CELV; const kind = ev.cel, mates = this.A.filter(p => p !== S), wall = kind === 'crowd' || kind === 'bestseat', post = kind === 'box'; const cx = post ? this.X(100) - d * 2.4 : wall ? this.X(76) : clamp(S.x - d * 5, 8, 92), cy = wall ? 8 : post ? 1.6 : clamp(ev.y1, 18, 43);
    if (!this.celOn) {
      this.celOn = true; this.fx = []; this.cheer = null; this.say?.(ev.celTxt); this.star = null; this.ref.hid = true; this.snapped = false; const c = this.cc = [cx, cy], pins = this.pins = mates.filter(p => p.i !== 8), row = [0, 1, 1, 2, 2, 2], off = [0, -1.6, 1.6, -3.2, 0, 3.2];
      this.cut(p => {
        if (p === S) return [c[0], c[1]]; if (p.s !== this.side) return [this.X(100) + (p.i % 3) * -d * .8, 4 + p.i * 4.2]; const j = pins.indexOf(p), n = mates.indexOf(p), a = Math.PI * (1.08 + .84 * n / 11), ring = n / 12 * 6.283;
        if (kind === 'bowling') return j >= 0 && j < 6 ? [c[0] - d * (11 + row[j] * 2), c[1] + off[j]] : [c[0] - d * (6 + p.i % 4 * 2), c[1] - 10 - p.i % 3];
        if (kind === 'shine' && j === 0) return [c[0] - d * 3.3, c[1] + .1]; if (kind === 'jump' && j === 0) return [c[0] - d * 6, c[1]];
        if (kind === 'high') return [c[0] - d * (4 + n * 1.9), c[1] - 2.2]; if (kind === 'row' && j >= 0 && j < 7) return [c[0] - d * (2.6 + j * 2.6), c[1]];
        if (kind === 'hug') return [c[0] + Math.cos(ring) * 13, c[1] + Math.sin(ring) * 12]; if (kind === 'selfie') return [c[0] - d * (2.6 + (n % 6) * 1.7), c[1] - 1.6 + Math.floor(n / 6) * -2.6];
        if (wall) return [c[0] - d * 8 + n * 1.6 * d, c[1] + 7 + n % 3 * 1.8]; if (post) return [c[0] - d * (5 + n % 5 * 1.8), c[1] + 3 + Math.floor(n / 5) * 2.6];
        if (kind === 'invade') return [c[0] + Math.cos(ring) * 3.6, c[1] + Math.sin(ring) * 3.4];
        return [c[0] + Math.cos(a) * 9.5 - d * (kind === 'shuffle' || kind === 'plane' || kind === 'slide' ? 4 : 1.5), c[1] - 1 + Math.sin(a) * 10];
      });
      if (kind === 'invade') { const me = this.T[this.side].kit; this.fans = Array.from({ length: 74 }, (_, i) => { const top = i % 3 > 0, a = i / 74 * 6.283 * 5, R0 = 5.5 + (i % 13) * 1.05; return { x: c[0] + rnd(-30, 30), y: top ? -1 : 61, tx: c[0] + Math.cos(a) * R0 * 1.15, ty: clamp(c[1] + Math.sin(a) * R0 * .85, 2, 59), t: this.et + .35 + i * .034, ph: i, n: i, face: 1, k: i % 4 ? { ...me, s: '#3a4a6b' } : { a: pick(['#fff6e4', '#ffc629', '#8ed4ea', '#5b5566']), b: '#1d1a26', pat: 'plain', s: '#3a4a6b' } }; }); }
      if (wall) this.fans = Array.from({ length: 9 }, (_, i) => { const q = x => c[0] - d * 5 + x; const px = q((i - 4) * 2.05 + (i > 3 ? 1 : -1) * .6); return { x: px, y: -1.7 - (i % 2) * .5, tx: px, ty: -1.7 - (i % 2) * .5, t: 0, ph: i, n: i * 3 + 1, face: 1, z0: kind === 'bestseat' ? 1.6 : 2, sit: kind === 'bestseat', k: i % 3 ? { ...this.T[this.side].kit, s: '#3a4a6b' } : { a: pick(['#fff6e4', '#8ed4ea', '#ffc629']), b: '#1d1a26', pat: 'plain', s: '#3a4a6b' } }; });
      this.cam = clamp(cx - d * 5, this.view / 2 - 13, 113 - this.view / 2);
    }
    const [x, y] = this.cc, pins = this.pins; for (const p of [...this.A, ...this.D]) if (p !== S) { this.put(p, p.x, p.y); if (!(kind === 'bowling' && pins.indexOf(p) >= 0 && pins.indexOf(p) < 6)) p.pose = p.s === this.side ? 'clap' : null; p.look = p.s === this.side ? Math.sign(S.x - p.x) || 1 : 0; }
    this.line = x; this.dl = this.X(100); S.look = -d; S.rot = 0; let fx = 1.6, zoom = 1.7; const once = (n, f) => { if (!S.cap[n]) { S.cap[n] = 1; f(); } }; if (k >= CEL[kind].s) this.snap('cel');
    if (!['crowd', 'bestseat'].includes(kind)) this.loose(x + d * 1.8, y + 1.4, .25);
    if (kind === 'arrow') { this.put(S, x, y); S.pose = k < .25 ? null : k < 1.15 ? 'bow' : 'loosed'; if (k > .3 && k < 1.15) this.prop = { x: x - d * (1.9 - seg(k, .3, 1) * .8), y, z: 3.1, d: -d }; else if (k >= 1.15) this.prop = { x: x - d * (2 + (k - 1.15) * 34), y, z: 3.1 + (k - 1.15) * 5, d: -d }; for (const p of mates) if (k > 1.5) p.pose = p.i % 2 ? 'bow' : 'clap'; fx = 4; }
    else if (kind === 'high') { const u = seg(k, .2, 3.1), px = x - d * u * 24; this.put(S, px, y); S.pose = Math.sin(k * 16) > -.2 ? 'five' : null; for (const p of mates) { p.look = d; const q = Math.abs(p.x - px); p.pose = q < 2.2 ? 'high' : 'clap'; } fx = u * 24; }
    else if (kind === 'jump') { const m = pins[0], u = seg(k, .2, .85); for (const [t0] of [[.75], [1.75]]) { const q = seg(k, t0, t0 + .7), z = Math.sin(q * Math.PI) * 4.4; if (q > 0 && q < 1) { S.z = m.z = z; S.pose = m.pose = 'leap'; } } this.put(S, x - d * u * 1.9, y); this.put(m, x - d * (6 - u * 2.1), y); S.look = -d; m.look = d; if (k > 1.05) once('b', () => { this.shake = .1; this.party(x - d * 3, y, this.side); }); for (const p of mates) if (p !== m && k > .8) { p.pose = 'cheer'; } fx = 3; }
    else if (kind === 'hug') { this.put(S, x, y); S.pose = k < .9 ? 'cheer' : 'proud'; mates.forEach((p, n) => { const a = n / 12 * 6.283, q = ease(seg(k, .05, 1.1)), R0 = lerp(12, 2 + n % 3 * .9, q); this.put(p, x + Math.cos(a) * R0, y + Math.sin(a) * R0 * .85); p.pose = q > .9 ? 'grab' : null; if (q > .95) p.z = Math.abs(Math.sin(k * 9)) * .8; }); if (k > 1.2) S.z = Math.abs(Math.sin(k * 9)) * 1; fx = 0; }
    else if (kind === 'point') { this.put(S, x - d * 3 * seg(k, .1, 1), y); S.pose = k > .8 ? 'up1' : null; if (k > 1.4) once('g', () => { for (let i = 0; i < 16; i++) this.conf.push({ x: S.x + rnd(-2, 2), y, z: 7, vx: rnd(-3, 3), vy: 0, vz: rnd(2, 9), c: '#ffc629', l: 1 }); }); fx = 3; }
    else if (kind === 'plane') { const a = k * 1.9; this.put(S, x - d * (4 + Math.sin(a) * 7), y + Math.sin(a * 2) * 4.5); S.pose = 'wings'; S.look = Math.cos(a) > 0 ? -d : d; S.rot = Math.cos(a * 2) * .22; S.z = .4 + Math.abs(Math.sin(k * 7)) * .3; fx = 4; zoom = 1.5; }
    else if (kind === 'slide') { const u = seg(k, 0, .45), q = 1 - Math.pow(1 - seg(k, .45, 1.6), 2); this.put(S, x + d * (3 - u * 4) - d * q * 9, y); S.pose = k < .45 ? null : 'kneel'; if (k > .45 && k < 1.3 && Math.random() < .5) this.dust(S.x + d, y + .4, 2); if (k > 1.6) once('p', () => this.party(S.x, y, this.side)); fx = 5; }
    else if (kind === 'shuffle') { const go = seg(k, .15, 2.7); this.put(S, x - d * 8 * go, y); S.pose = k < 2.7 ? 'shuffle' : 'goggles'; if (k > 2.7) once('z', () => this.party(S.x, S.y, this.side)); fx = 4; }
    else if (kind === 'shine') { const m = pins[0]; this.put(S, x, y); m.look = d; S.pose = 'proud'; m.pose = 'shine'; if (Math.floor(k * 6) !== S.cap.q) { S.cap.q = Math.floor(k * 6); for (let i = 0; i < 2; i++) this.conf.push({ x: x - d * 1.9, y: y + .6, z: .8, vx: rnd(-4, 4), vy: 0, vz: rnd(4, 8), c: pick(['#fff', '#ffc629']), l: .5 }); } if (k > 2.9) { m.pose = 'cheer'; S.pose = 'flex'; } }
    else if (kind === 'row') { this.put(S, x, y); const crew = [S, ...pins.slice(0, 7)], g = Math.sin(this.t * 6) * .5; crew.forEach(p => { const at = p === S ? x : p.cap.r ?? (p.cap.r = p.x); p.look = d; p.pose = k < .3 ? null : 'row'; this.put(p, at + d * g, y); }); fx = 9; zoom = 1.35; }
    else if (kind === 'robot') { this.put(S, x - d * (2 + Math.floor(k * 2.4) * .5), y); S.pose = 'robot'; S.look = Math.floor(k * 1.4) % 2 ? d : -d; fx = 3; }
    else if (kind === 'spike') { this.put(S, x, y); S.pose = k < .75 ? 'high' : k < 1.05 ? 'bowl' : 'flex'; if (k < .75) this.loose(x - d * 1, y + .1, 6.4); else { const u = k - .75; if (u < .12) this.loose(x - d * 1.4, y + .2, 6.4 * (1 - u / .12)); else { once('s', () => { this.shake = .18; this.dust(x - d * 1.4, y + .4, 16, '#fff6e4'); }); const q = u - .12; this.loose(x - d * (1.4 + q * 5), y + .2, Math.max(.3, 26 * q - 24 * q * q)); this.b.spin = k * 18; } } fx = 1.6; }
    else if (kind === 'night') { this.put(S, x, y); S.pose = k < 1.9 ? 'sleep' : 'down'; if (k > .5) this.zz = k; for (const p of mates) if (k > 1.2) p.pose = p.i % 2 ? 'sleep' : 'clap'; }
    else if (kind === 'bowling') {
      const rel = .8, hit = 1.65; this.put(S, x - d * 2.4 * seg(k, .2, rel), y); S.pose = k < .2 ? null : k < rel + .25 ? 'bowl' : k > hit ? 'cheer' : null; if (k < rel) this.loose(S.x - d * .8, y + .3, 1.1); else { const u = (k - rel) / (hit - rel); this.loose(x - d * (3.2 + 7.8 * Math.min(u, 1.5)), y + .2, .3); this.b.spin = -d * k * 16; }
      pins.slice(0, 6).forEach((p, j) => { p.look = d; const f = k - hit - [0, .1, .13, .22, .2, .26][j]; if (f < 0) { p.pose = 'pin'; return; } const g = Math.min(f / .4, 1), o = p.y - y; if (!p.cap.o) p.cap.o = [p.x, p.y, Math.sign(o) || (j ? 1 : -1)]; this.put(p, p.cap.o[0] - d * g * 2.2, p.cap.o[1] + p.cap.o[2] * g * 1.6); p.z = Math.sin(g * Math.PI) * 2; p.pose = g < 1 ? 'fly' : 'down'; p.dazed = true; }); if (k > hit) once('s', () => { this.shake = .25; this.flash('Strike!', this.side); this.dust(x - d * 11, y, 14, '#fff6e4'); }); fx = 6.5; zoom = 1.35;
    } else if (kind === 'crowd' || kind === 'bestseat') { // over the advertising boards and into the stand
      const u = seg(k, .1, .85), j = seg(k, .85, 1.3), up = kind === 'bestseat' ? 1.7 : 2.3; this.put(S, x - d * 5 * u, lerp(y, -1.6, u)); S.z = j < 1 ? up * j + Math.sin(j * Math.PI) * 2.4 : up; this.b.h = null; this.loose(x + d * 1, y + 2, .25);
      if (k > .85 && j < 1) S.pose = 'leap'; else if (j >= 1) { S.pose = kind === 'bestseat' ? 'sit' : 'cheer'; if (kind === 'bestseat') S.look = 1; once('p', () => { this.party(S.x, -1, this.side); }); if (kind === 'crowd') S.rot = Math.sin(k * 6) * .12; } if (kind === 'bestseat' && j >= 1) for (const p of mates) p.pose = p.i % 3 ? 'clap' : 'proud'; if (j >= 1) this.cheerCrowd = true; fx = 5; zoom = 1.6; this.focus = [x - d * 5, 2.5];
    } else if (kind === 'box') { this.put(S, x, y); S.look = d; S.pose = k < 2.5 ? 'jab' : 'flex'; this.wob = k > .3 && k < 2.6 ? { x: this.X(100), y: 0 } : null; if (k < 2.5 && Math.random() < .12) this.dust(this.X(100), .6, 1, '#fff'); this.loose(x - d * 1.6, y + 2, .25); if (k > 2.5) once('d', () => this.flash('K.O.!', this.side)); fx = 0; }
    else if (kind === 'selfie') { this.put(S, x, y); S.look = -d; S.pose = 'phone'; S.look = d; for (const p of mates) { p.look = d; p.pose = p.i % 2 ? 'cheer' : 'five'; } if (k > 2) once('c', () => { this.wipe = .22; this.flash('Click!', this.side); }); fx = 4; zoom = 1.6; }
    else if (kind === 'flip') { const run = seg(k, 0, .7), q = seg(k, .7, 1.55), q2 = seg(k, 1.75, 2.6); this.put(S, x + d * (4 - run * 4) - d * 0, y); S.look = -d; const f = q > 0 && q < 1 ? q : q2 > 0 && q2 < 1 ? q2 : 0; if (f) { S.z = Math.sin(f * Math.PI) * 5.5; S.rot = -f * 6.283; S.pose = 'grab'; } else if (k > .7) { S.pose = k > 2.6 ? 'cheer' : 'ready'; } if (q >= 1) once('a', () => this.dust(x, y, 8)); if (q2 >= 1) once('b', () => { this.dust(x, y, 10); this.party(x, y, this.side); }); if (f) for (const p of mates) p.pose = 'cheer'; fx = 0; }
    else if (kind === 'invade') { this.put(S, x, y); const lift = seg(k, 1.8, 2.6); S.z = lift * 4.2 + (lift === 1 ? Math.sin(k * 5) * .4 : 0); S.pose = 'cheer'; mates.forEach((p, n) => { p.pose = n < 4 && lift ? 'high' : 'cheer'; if (n < 4) this.put(p, x + [-1.5, 1.5, -.7, .9][n], y + [.2, .3, -1.2, 1.1][n]); }); if (k > .4) once('f', () => this.flash('They are on the field!', this.side)); if (Math.random() < .12) this.party(x + rnd(-14, 14), y + rnd(-8, 8), this.side); fx = 0; zoom = 1.12; }
    if (!wall) this.focus = [x - d * fx, y]; this.zoomTo = zoom;
  }
  // tunnel on the far sideline at halfway
  planOut(ev) {
    this.cheer = null; this.focus = [50, 22]; this.cam = 50; this.dur = 5; if (ev.big) this.flash(ev.big, null); const all = this.P.flat(); for (const p of all) { p.x = 50; p.y = -1; p.hid = true; p.pose = null; p.z = 0; p.dazed = false; } this.ref.x = 50; this.ref.y = 20; let popped = 0;
    this.script = t => { this.focus = [50, 22]; this.line = 50; this.loose(50, 30, .3); if (!popped) { popped = 1; this.party(46, 1, 0); this.party(54, 1, 1); }
      all.forEach(p => { const s = -this.fwd(p.s), t0 = .25 + p.i * .17, tx = 50 + s * (7 + (p.i % 4) * 4.2), ty = 12 + (p.i * 17 % 13) * 3.3; p.hid = t < t0; if (t < t0) { this.put(p, 50 + s, -1); p.x = 50 + s; p.y = -1; return; } const u = t - t0; if (u < .75) this.put(p, 50 + s * (1 + u * 3), -1 + u * 11); else this.go(p, 'o', t, t0 + .75, t0 + 2.6, tx, ty, ease); if (t > t0 + 2.7) p.pose = p.i % 3 ? null : 'cheer'; }); };
  }
  planIn(ev) {
    const all = this.P.flat(), full = ev.type === 'full', win = full ? (this.scoreNow?.() ?? 0) : 0, w0 = full ? 1.9 : .5; this.cheer = null; this.dur = full ? 6.6 : 5; const order = [...all].sort((a, b) => Math.hypot(a.x - 50, a.y) - Math.hypot(b.x - 50, b.y)); this.broken = false; if (full && win) { const s = win > 0 ? 0 : 1; this.party(this.b.x, 30, s); }
    this.script = t => { this.loose(this.b.x, this.b.y, .3); this.focus = [lerp(this.b.x, 50, ease(seg(t, .2, 1.4))), lerp(this.b.y, 20, seg(t, .2, 1.4))];
      order.forEach((p, n) => { const won = full && win && (win > 0) === (p.s === 0), t0 = w0 + n * .045, D1 = p.d1 && p.cap.a ? p.d1 : (p.cap.a = 1, p.d1 = clamp(Math.hypot(p.x - 50, p.y - 5) / 13, .5, 2.9)), t1 = t0 + D1; if (t < t0) { this.put(p, p.x, p.y); p.pose = full ? (won ? 'cheer' : t > .4 ? 'ready' : null) : null; return; } if (p.pose === 'cheer' || p.pose === 'ready' || p.pose === 'down') p.pose = null; if (t < t1) this.go(p, 'i', t, t0, t1, 50 + (p.s ? 1.2 : -1.2), 5); else { const u = (t - t1) / .5; this.put(p, 50 + (p.s ? 1.2 : -1.2) * (1 - u * .5), 5 - u * 6); if (u >= 1) p.hid = true; } });
      if (full && win && t > 1) this.snap('win'); if (t > this.dur - .7) this.ref.hid = true; };
  }
  planScrum(ev, d, X) { // 3-2-1 packs, tunnel square to touch, halfback feeds from the referee's side then drops behind his lock, backs 5 m behind the last row
    const A = this.A, D = this.D, rx = X(ev.x0), y = ev.y0, mx = rx + d * 4.4, half = A[6], dhalf = D[6], S = { 7: [.95, -1.7], 8: [.95, 0], 9: [.95, 1.7], 10: [2.7, -.95], 11: [2.7, .95], 12: [4.3, 0] }, T0 = 1.35, feed = 1.8, hy = y + 4.2; this.dur = 3.75; this.refPose = 'sc'; this.refAt = [mx - d * 1.5, y + 7.5];
    const back = (p, d1) => { const o = { 0: [11, y + (30 - y) * .7], 1: [7.5, 5], 2: [6.4, 13], 3: [6.4, 46], 4: [7.5, 55], 5: [5.6, clamp(y + (y > 30 ? -9 : 9), 6, 54)] }[p.i]; return o && [mx - d1 * (4.3 + o[0]), o[1]]; };
    this.script = t => {
      this.line = rx - d * 2; this.dl = clamp(mx + d * 9.6, 0, 100); if (t > .9) this.refPose = null; const rock = t > T0 ? Math.sin(t * 7) * .22 + (t > 2.2 ? d * (Math.min(t, 3) - 2.2) * .5 : 0) : 0, gap = t < T0 ? 1.3 : lerp(1.3, 0, seg(t, T0, T0 + .12));
      for (const [P, s] of [[D, d], [A, -d]]) { const dt0 = P === D ? 0 : .12; for (const i in S) { const p = P[i], [a, b] = S[i], tx = mx + s * (a + gap) + rock, ty = y + b * (s < 0 ? 1 : -1); if (t < 1.05 + dt0) this.go(p, 's', t, dt0, 1.05 + dt0, tx, ty, ease); else this.put(p, tx, ty); if (t > .95 + dt0) p.pose = 'bind'; } for (const p of P) { const q = back(p, P === A ? d : -d); if (q) { p.aim = [clamp(q[0], -6, 106), q[1]]; p.quick = true; } } }
      dhalf.aim = [mx + d * 6.2, y + 1.5]; dhalf.quick = true;
      if (t > T0 && !this.shown) { this.shown = true; this.shake = .1; this.dust(mx, y, 12); if (ev.big) this.flash(ev.big, this.side); }
      if (t < feed + .15) { this.go(half, 'h', t, 0, 1.1, mx - d * .2, hy); half.look = d; if (t > 1.1) half.pose = t > feed - .2 ? 'crouch' : 'hold'; } else { this.go(half, 'h2', t, feed + .15, 2.85, rx - d * 1.9, y + .7, ease); half.look = d; if (t > 2.85) { this.put(half, rx - d * 1.9, y + .7); half.pose = t < 3.3 ? 'crouch' : 'hold'; if (t > 3.15) this.b.h = half; } } if (t >= 3.15) { if (t > 3.6) this.pack = [...Object.keys(S).flatMap(i => [A[i], D[i]]), half].map(p => [p, p.nx ?? p.x, p.ny ?? p.y, p === half ? 'hold' : 'bind']); } else if (t < feed) this.loose(half.x + d * .3, half.y - .4, 1.7); else { const u = seg(t, feed, feed + .25), v = seg(t, feed + .3, 2.9); this.loose(lerp(mx, mx, u) - d * v * 4.9, lerp(hy - .8, y, u), .25); this.b.spin = t * 9; }
    };
  }
  fwd(s) { return s ^ this.fl ? -1 : 1; }
  C0(p) { return p.nx ?? p.x; }
  planFG(ev, d, X) {
    const A = this.A, rx = X(ev.x0), ry = ev.y0, ruck = this.ruck(ev, rx, ry, d), T0 = this.Truck, K = A[ev.who], kx = rx - d * 11, ky = clamp(lerp(ry, 30, .4), 8, 52), tc = T0 + .62, tk = tc + .45, my = ev.ok ? 30 : ky < 30 ? 22 : 38, F = this.shot(kx + d, ky, my, X, tk), tl = F.tp, te = F.tl + .55; this.dur = te + (ev.ok ? 1.5 : .5); this.tell = tl;
    this.script = t => {
      ruck(t); if (t < T0) { K.aim = [kx, ky]; K.quick = true; } else if (t < tc) { this.go(K, 'gk', t, T0, tc, kx, ky); this.pass([rx - d * 1.7, ry], [kx, ky], seg(t, T0, tc), 1); } else if (t < tk) { this.put(K, kx + d * seg(t, tc, tk), ky); this.b.h = K; if (t > tk - .14) K.pose = 'kick'; }
      if (t > T0) this.dl = this.dl0 - d * clamp((t - T0) * 8, 0, 9); if (t >= tk) { if (t < tk + .3) { this.put(K, kx + d, ky); K.pose = 'kick'; } const [x, y, z, sp] = F.at(t); this.loose(x, y, z); this.b.spin = sp; } if (t >= tl) { this.big(); if (ev.ok) { K.pose = 'cheer'; this.cheer = this.side; if (t > te) { this.focus = [K.x + d * 1.5, K.y]; this.zoomTo = 1.6; } if (t > te + 1) this.snap('fg'); } }
    };
  }
  cut(f) { for (const p of this.P.flat()) { const q = f(p); p.x = q[0]; p.y = q[1]; p.pose = null; p.z = 0; p.dazed = false; } this.wipe = .22; }
  // Kick-off from halfway, or a drop-out from the goal line or the 20. The receiving side is this.side, so the ball comes at them.
  planKO(ev, d, X) {
    const A = this.A, D = this.D, C = ev.won ? D[ev.who] : A[ev.who], H = ev.via != null ? A[ev.via] : null, K = D[kickerOf(this.T[1 - this.side].xiii)], kx = X(ev.k0), place = ev.kind === 'kickoff', short = ev.how === 'short', cx = X(ev.cx), ex = X(ev.x1), ey = ev.y1, near = short ? .55 : 1;
    const spot = [[34, 30], [30, 8], [21, 17], [21, 43], [30, 52], [27, 38], [27, 22], [24, 24], [15, 30], [24, 36], [14, 14], [14, 46], [19, 30]]; // depth in front of the kicker, at least 10 m away as the law requires
    this.cut(p => p.s === this.side ? [clamp(kx - d * (10.5 + spot[p.i][0] * near * (place ? 1 : .8)), -3, 103), spot[p.i][1]] : [kx + d * (p === K ? (place ? 5 : 1.5) : 1.2 + (p.i % 3) * .5), p === K ? 30 : 4 + p.i * 4.3 + (Math.abs(4 + p.i * 4.3 - 30) < 2 ? 3 : 0)]);
    this.cam = clamp(kx - d * 8, 12, 88); this.loose(kx, 30, .4); if (!place) this.refPose = 'point';
    const tk = place ? .75 : 1, tl = tk + (short ? 1.15 : place ? 1.75 : 1.65), hx = cx, hy = clamp(ey + (ey > 30 ? -7 : 7), 6, 54), tp = tl + .32, tc = tp + .3, sx = cx - d * 1.2, C1 = curve([[sx, ey], [lerp(sx, ex, .4), clamp(ey + 1.8, 3, 57)], [lerp(sx, ex, .75), clamp(ey - 1.2, 3, 57)], [ex, ey]]), tE = short ? tl + .55 : tc + C1.len / 10.5, out = ev.bad;
    const T1 = ev.won ? A : D, tack = T1.filter(p => p !== K && !this.wears(p).gone && [7, 9, 10, 11, 12, 2, 3].includes(p.i)).sort((a, b) => Math.abs(a.y - ey) - Math.abs(b.y - ey)).slice(0, 3), rival = short && !out ? (ev.won ? A : D).filter(p => p !== K && !this.wears(p).gone && ![0, 7, 9].includes(p.i)).sort((a, b) => Math.abs(a.y - ey) - Math.abs(b.y - ey))[0] : null; this.dur = tE + (out ? .9 : .5); const oy = ey < 30 ? -3 : 63; if (ev.drop) this.dur = tl + 1.1; this.clk = [tk, this.dur]; // the clock starts when boot meets ball
    this.script = t => {
      this.line = short ? kx - d * 13 : lerp(X(34), ex, seg(t, tl, tE)); this.dl = short ? kx - d * 8 : lerp(kx, ex + d * 3, seg(t, tk, tE));
      if (t < tk) {
        this.go(K, 'k', t, .1, tk, kx + d * .8, 30); if (t > tk - .12) K.pose = 'kick'; else if (!place) K.pose = 'hold';
        if (place) { this.loose(kx, 30, .7); this.b.spin = 1.3; } else if (t < tk - .3) this.b.h = K; else { const u = seg(t, tk - .3, tk); this.loose(kx + d * .2, 30.2, u < .6 ? 1.8 * (1 - u / .6) + .2 : .2 + (u - .6) * 2); }
        for (const p of [...A, ...D]) if (p !== K) { this.put(p, p.x, p.y); if (p.s === this.side) p.pose = 'ready'; } return;
      }
      if (t < tk + .2) K.pose = 'kick';
      if (t < tl) { const u = seg(t, tk, tl); this.loose(lerp(kx, cx, u), lerp(30, out === 1 ? oy : H ? hy : ey, u), .8 + Math.sin(u * Math.PI) * (short ? 10 : 17) + u * (out ? 0 : 1.6)); this.b.spin = t * 8; if (!out) this.go(H || C, 'c', t, tk + (short ? 0 : .1), tl, H ? hx : cx, H ? hy : ey); if (H) { C.aim = [sx - d * 4.5, ey]; C.quick = true; } }
      if (short) {
        for (const p of D) if (p !== C && p !== K && p !== rival) { p.aim = out === 2 ? [kx - d * (1.5 + p.i % 3), lerp(p.y, ey, .05)] : [kx - d * (6 + p.i % 4), lerp(p.y, ey, .4)]; p.quick = true; }
        if (out) { if (t >= tl) { this.big(); if (out === 2) { const e = seg(t, tl, tE); this.loose(cx - d * e * .8, ey, .35 + Math.abs(Math.sin(e * 7)) * (1 - e) * 1.4); this.refPose = 'sig'; return; } this.loose(cx - d * seg(t, tl, tE) * 2, oy + Math.sign(oy - 30) * seg(t, tl, tE) * 2, .4); this.flag = oy < 30 ? 0 : 1; this.refPose = 'sig'; } return; }
        if (rival) { this.go(rival, 'r', t, tk + .1, tl, cx + (ev.won ? -d : d) * 1.2, ey + .5); if (t > tl - .35 && t < tl + .22) { const z = Math.sin(seg(t, tl - .35, tl + .22) * Math.PI); C.z = z * 3; rival.z = z * 2.3; C.pose = rival.pose = 'leap'; } }
        if (t >= tl) { this.put(C, cx, ey); this.b.h = C; if (t > tl + .22) { C.z = 0; if (ev.big) this.big(); if (rival) { rival.pose = 'grab'; rival.z = 0; this.put(rival, cx + (ev.won ? -d : d) * 1.1, ey + .4); } } if (t > tE) { C.pose = 'down'; if (rival) rival.pose = 'down'; } if (t > tl + .1) this.snap(ev.won ? 'short' : 'no'); } return;
      }
      if (ev.drop) { if (t >= tl) { const e = seg(t, tl, tl + .75); this.put(H, hx, hy); H.look = d; H.pose = e < 1 ? 'crouch' : null; this.loose(hx + d * e * 3.5, hy + e * 1.6, (1 - e) * 1.8 + .3); this.b.spin = e * 12; this.big(); } return; }
      if (t >= tl && t < tp) { this.put(H, hx, hy); this.b.h = H; if (t > tp - .12) H.pose = 'pass'; } if (t >= tl && t < tc) { this.go(C, 'g', t, tl - .2, tc, sx, ey); } if (t >= tp && t < tc) { H.pose = 'pass'; this.pass([hx, hy], [sx, ey], seg(t, tp, tc)); }
      if (t >= tc) { const u = seg(t, tc, tE), q = C1.at(u); this.put(C, q[0], q[1]); C.lean = q[2] * .2; this.b.h = C; if (t > tE - .15) C.pose = 'drive'; if (t > tE + .1) C.pose = 'down'; }
      tack.forEach((p, i) => { p.quick = true; const q = C1.at(seg(t, tc, tE)); p.aim = [q[0] + d * (1.2 - i), q[1] + (i - 1) * 1.3]; if (t > tE - .1 && Math.hypot(p.x - ex, p.y - ey) < 3.5) p.pose = t > tE + .14 && i < 2 ? 'down' : 'grab'; });
    };
  }
  // Penalty kicked for touch: kicker on the mark, defence back 10, flag up where it crosses
  planTouch(ev, d, X) {
    const K = this.A[ev.who], kx = X(ev.x0), ky = ev.y0, lx = X(ev.x1), ly = ev.y1, tk = 1.15, tl = tk + 1.35; this.dur = tl + .8; this.refPose = 'sig'; const F = this.D[0];
    this.script = t => {
      this.line = lerp(kx - d * 1.5, lx - d * 6, seg(t, tk, tl)); this.dl = lerp(kx + d * 10, lx + d * 10, seg(t, tk + .1, tl)); if (Math.abs(this.X(100) - this.dl) > 100) this.dl = this.X(100); this.dl = clamp(this.dl, 0, 100); if (t > .8) this.refPose = null;
      if (t < tk) { this.go(K, 'k', t, 0, tk - .25, kx - d * .6, ky, ease); this.b.h = K; K.pose = t > tk - .14 ? 'kick' : t > .5 ? 'hold' : null; return; } if (t < tk + .3) { this.put(K, kx - d * .2, ky); K.pose = 'kick'; }
      const u = seg(t, tk, tl); if (t < tl) { this.loose(lerp(kx, lx, u), lerp(ky, ly, u), .8 + Math.sin(u * Math.PI) * 12); this.b.spin = t * 14; if (!ev.ok) F.aim = [lx, ly]; F.quick = true; } else if (ev.ok) { const q = seg(t, tl, this.dur); this.loose(lx + d * q * 2, ly + Math.sign(ly - 30) * q * 2.5, .4); this.flag = ly < 30 ? 0 : 1; } else { this.put(F, lx, ly); this.b.h = F; F.pose = 'hold'; F.look = -d; }
    };
  }
  // Flight of a kick at goal. It passes the posts at (100, my), clears the bar if good, and lands behind them.
  shot(gx, gy, my, X, tk) {
    const px = X(100), d = Math.sign(px - gx) || 1, D = Math.max(6, Math.abs(px - gx)), L = D + 6.5, u0 = D / L, T = .95 + L / 27, h = clamp(8.6 / (4 * u0 * (1 - u0)), 9.5, 19), sl = (my - gy) / D, tp = tk + T * u0, tl = tk + T;
    return { tp, tl, end: tl + 1.1, at: t => { const u = (t - tk) / T; if (u <= 1) return [gx + d * L * u, gy + sl * L * u, .6 + 4 * h * u * (1 - u), t * 10]; const k = t - tl, e = 1 - Math.exp(-k * 2.2); return [gx + d * (L + 2.6 * e), gy + sl * L + e * 1.2, .5 + Math.abs(Math.sin(k * 6.2)) * 3 * Math.exp(-k * 2.6), tl * 10 + e * 9]; } };
  }
  planGoal(ev, d, X) {
    const A = this.A, K = A[ev.who], gx = X(ev.x0), gy = ev.y0, tk = 1.15, my = ev.ok ? 30 + clamp((gy - 30) * .04, -2, 2) : gy < 30 ? 22.5 : 37.5, S = this.shot(gx, gy, my, X, tk); this.cut(p => p.s === this.side ? (p === K ? [gx - d * 6, gy + 2.5] : [gx - d * (13 + p.i % 3 * 2), 6 + p.i * 4]) : [X(101.5), p.i * 4.6 < 28 ? 3 + p.i * 3.3 : 36 + (p.i - 6) * 3.4]); this.cam = gx + d * 8; this.dur = S.end + (ev.up ? .7 : 0); this.tell = S.tp;
    this.script = t => {
      this.line = gx - d * 6; this.dl = X(101); for (const p of this.P.flat()) if (p !== K) this.put(p, p.x, p.y); if (t < .4) { this.put(K, K.x, K.y); K.pose = null; } else if (t < tk) this.go(K, 'r', t, .4, tk, gx - d * .7, gy, u => u * u); else { this.put(K, gx - d * .5, gy); if (t < tk + .35) K.pose = 'kick'; }
      if (t > tk - .1 && t < tk) K.pose = 'kick'; if (t < tk) { this.loose(gx, gy, .8); this.b.spin = 1.3; } else { const [x, y, z, sp] = S.at(t); this.loose(x, y, z); this.b.spin = sp; }
      if (ev.up) { const F = this.D[0], [lx, ly] = S.at(S.tl); if (t < S.tl) this.go(F, 'f', t, tk, S.tl, lx, ly); else { this.go(F, 'o', t, S.tl + .1, S.end + .6, X(94), 30); this.b.h = F; F.pose = t > S.end + .5 ? 'hold' : null; F.look = -d; } }
      if (t > S.tp) { this.big(); if (ev.ok) { K.pose = 'cheer'; this.cheer = this.side; } }
    };
  }
  update(dt) {
    if (this.ev && !this.told && this.tell != null && this.et >= this.tell) this.tellNow();
    const ev = this.ev, b = this.b, all = this.P.flat(); for (const p of all) { p.ctl = false; p.aim = null; p.quick = false; p.busy = false; p.look = 0; } this.focus = null; this.zoomTo = 1;
    if (ev) { this.et += dt; if (this.et > (this.Truck ?? 0) + .1 || ev.type !== 'run') for (const p of all) if (p.pose && ['crouch', 'pass', 'ready', 'bind', 'shuffle', 'shine', 'clap', 'proud', 'goggles', 'bowl', 'pin', 'flex', 'bow', 'loosed', 'up1', 'wings', 'kneel', 'sleep', 'phone', 'sore', 'tapit', 'five', 'high', 'hold', 'row', 'robot', 'jab', 'sit', 'kick', 'step', 'fend', 'ptb', 'leap'].includes(p.pose) && !(ev.held && this.et > this.dur - .4)) p.pose = null; this.script(this.et); if (this.et >= this.dur) { if (ev.up && this.b.h) this.held = [[this.b.h, this.b.h.x, this.b.h.y, 'hold']]; else if (ev.type === 'scrum') this.held = this.pack; else if (ev.held) this.held = all.filter(p => p === this.b.h || p.pose === 'grab').map(p => [p, p.x, p.y, p.pose]); const f = this.done; this.done = null; this.ev = null; if (f) f(); } }
    const d1 = this.d0 ?? 1; if (!this.ev && this.held) for (const [p, x, y, z] of this.held) { this.put(p, x, y); p.pose = z; if (z === 'hold') p.look = this.upHold ? -d1 : d1; }
    if (!this.ev && this.re) this.reStep(dt);
    const d = this.d0 ?? 1, side = this.side ?? 0, line = this.line ?? 50, dl = this.dl ?? line + d * 10;
    for (const p of all) {
      const ox = p.x, oy = p.y;
      if (p.ctl) { const dx = p.nx - p.x, dy = p.ny - p.y, q = Math.hypot(dx, dy), m = Math.min(1, 24 * dt / (q || 1)); p.x += dx * m; p.y += dy * m; }
      else if (p.pose !== 'down' && p.pose !== 'dive' && p.pose !== 'fly') {
        let tx, ty, fast = 9.5; const off = p.s === side;
        if (this.cheer != null && p.s === this.cheer && this.end && p.i % 2) { tx = this.end[0] - d * (2 + p.i % 4); ty = this.end[1] + (p.i - 6) * 1.1; }
        else if (p.aim) { [tx, ty] = p.aim; if (p.quick) fast = 15; }
        else if (off) { tx = clamp(line - d * ATT[p.i][0], -6, 106); ty = lerp(ATT[p.i][1], b.y, [7, 9, 12, 8].includes(p.i) ? .45 : .08); fast = 11; }
        else if (p.i === 0) { const gap = (p.x - b.x) * d; if (this.broken) { tx = b.x + d * (gap > 2 ? Math.max(2, gap * .55) : -1.5); ty = b.y; fast = 11; } else { tx = clamp(line + d * 27, 1, 99); ty = lerp(30, b.y, .4); } }
        else if (p.i === 8 || p.i === 12) { tx = dl + d * 1.5; ty = b.y + (p.i === 8 ? 5.5 : -5.5); fast = this.broken ? 8.5 : 10; }
        else { tx = clamp(dl + d * (p.i === 1 || p.i === 4 ? 1.8 : 0), -3, 103); ty = lerp(DEFY[p.i], b.y, this.broken ? .4 : .12); fast = this.broken ? 8 + p.i % 4 * .7 : 11; }
        if (ev?.kr && !off && !p.aim && (p.x - b.x) * d > 1 && (tx - p.x) * d > 0) tx = p.x; // nobody backs away from a kick return
        const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy), want = Math.min(dist * 4, fast); p.v += clamp(want - p.v, -50 * dt, 26 * dt); if (dist > .05) { const s = Math.min(dist, p.v * dt); p.x += dx / dist * s; p.y += dy / dist * s; }
      }
      const vx = (p.x - ox) / dt, vy = (p.y - oy) / dt, sp = Math.hypot(vx, vy); p.vx = lerp(p.vx || 0, vx, .3); p.vy = lerp(p.vy || 0, vy, .3); if (p.ctl) p.v = Math.min(sp, 12); p.mv = sp > 1.1 && (!p.pose || ['pass', 'fend', 'step', 'grab', 'drive'].includes(p.pose)); p.ph += dt * Math.min(sp * 1.75, 19); p.face = p.mv && Math.abs(vx) > 2.5 && !(p.s !== side && p.dl) ? Math.sign(vx) : p.mv && Math.abs(vx) > 1 ? p.face : this.fwd(p.s); if (p.look) p.face = p.look; else if (p.pose === 'fly') p.face = this.fwd(p.s);
      if (!p.ctl && p.z && !['fly', 'dive'].includes(p.pose)) p.z = 0;
    }
    // give the ball some room, and stop players standing inside each other
    const kx = b.h ? b.h.x : b.x, ky = b.h ? b.h.y : b.y;
    for (const p of all) { if (p.ctl || p.pose || p.busy || p.hid) continue; let dx = p.x - kx, dy = p.y - ky, q = Math.hypot(dx, dy * .7); if (q < 4.2 && !p.quick) { p.y += (dy < 0 ? -1 : 1) * (4.2 - q) * 3.2 * dt; p.x += (dx < 0 ? -1 : 1) * (4.2 - q) * 1.2 * dt; } for (const o of all) { if (o === p) continue; dx = p.x - o.x; dy = p.y - o.y; q = Math.hypot(dx, dy); if (q < 2.3 && q > .01) { p.x += dx / q * (2.3 - q) * 3 * dt; p.y += dy / q * (2.3 - q) * 3 * dt; } } p.y = clamp(p.y, 1, 59.5); }
    if (b.h) { b.x = b.h.x; b.y = b.h.y; b.z = 0; }
    const r = this.ref, rtx = this.refAt ? this.refAt[0] : line + d * 5, rty = this.refAt ? this.refAt[1] : b.y > 36 ? b.y - 14 : b.y + 14, rd = Math.hypot(rtx - r.x, rty - r.y), rs = Math.min(rd * 2, 10) * dt; r.mv = rd > 1; for (const j of this.tj) { const q = clamp(b.x + d * 2, -4, 104) - j.x; j.mv = Math.abs(q) > .6; j.x += clamp(q, -12 * dt, 12 * dt); j.face = Math.sign(q) || 1; j.ph = (j.ph || 0) + (j.mv ? dt * 13 : 0); } if (this.fans) for (const f of this.fans) if (this.et > f.t) { const dx = f.tx - f.x, dy = f.ty - f.y, q = Math.hypot(dx, dy); f.mv = q > .5; if (q > .2) { const m = Math.min(q, (f.v || 11) * dt); f.x += dx / q * m; f.y += dy / q * m; } f.ph += dt * (f.mv ? 15 : 0); f.face = Math.sign(dx) || 1; }
    if (rd > .1) { r.x += (rtx - r.x) / rd * rs; r.y += (rty - r.y) / rd * rs; r.face = Math.sign(b.x - r.x) || 1; } r.ph += r.mv ? dt * 14 : 0;
    this.cam += (clamp(this.focus ? this.focus[0] : b.x + d * 4, this.view / 2 - 13, 113 - this.view / 2) - this.cam) * Math.min(1, dt * 3.2);
    this.zoom = lerp(this.zoom || 1, this.zoomTo, Math.min(1, dt * 5)); if (this.wipe && this.celOn && this.et) this.zoom = Math.max(this.zoom, this.zoomTo * .9); if (this.focus) this.fz = this.focus;
    for (const f of this.fx) f.a += dt / Math.max(1, this.speed * .75) / (this.slow ? .5 : 1); this.fx = this.fx.filter(f => f.a < 1.6); this.shake = Math.max(0, (this.shake || 0) - dt); this.wipe = Math.max(0, (this.wipe || 0) - dt); if (this.bub != null && (this.bub += dt / Math.max(1, this.speed * .6) / (this.held && !this.ev && !(this.re && !this.re.set) ? .1 : 1)) > 2.4) this.bub = null; if (this.star && (this.star.a += dt * (this.slow ? 2.2 : 1.6)) > .6) this.star = null;
    for (const q of this.conf) { q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 24 * dt; q.l -= dt; if (q.z < 0) { q.z = 0; q.vx = q.vy = 0; } } this.conf = this.conf.filter(q => q.l > 0);
  }
  // Two cameras: TV side-on, or 'end', from up behind your own team looking downfield
  sx(x, y) { if (this.end3) { const F = this.F, z = Math.max(1.2, (x - this.ex) * F), k = this.es * this.ez / z; return this.W / 2 + ((y - 30) * F - this.ey) * k; } return this.W / 2 + (x - this.cam) * this.u * lerp(.86, 1.1, y / 60) + (30 - y) * this.u * .16; }
  sy(y, x) { if (this.end3) { const z = Math.max(1.2, (x - this.ex) * this.F); return this.hz + this.eh * this.ez / z; } return this.top + y * this.ky; }
  dep(x) { return (x - this.ex) * this.F; }
  k3(x, y, a = .86, b = 1.12) { return this.end3 ? clamp(Math.pow(this.ez / Math.max(2, this.dep(x)), .8), .2, 1.9) : lerp(a, b, y / 60); }
  key(x, y) { return this.end3 ? -this.dep(x) : y; }
  view3(p, vx, vy) { if (!this.end3) return null; const F = this.F; if (p.look) return p.pose === 'down' ? null : (p.look * F > 0 ? 'b' : 'f'); if (p.mv && Math.abs(vy) > Math.abs(vx) * 1.5) return null; const f = p.mv ? Math.sign(vx) || 1 : this.fwd(p.s); return f * F > 0 ? 'b' : 'f'; }
  aimCam(dt) { // work out the view behind your team, easing between attack and defence
    const F = this.F = this.fwd(0), att = (this.side ?? 0) === 0, cd = this.ev?.type === 'card' && this.focus, zb = cd ? 15 : att ? 19 : 29, q = att ? .34 : .27, b = this.b, bx = cd || this.focus && this.ev?.type === 'injury' ? this.focus[0] : b.x; if (this.F0 !== F || this.exs == null) { this.F0 = F; this.exs = bx; this.ey = 0; this.ez = zb; this.eq = q; }
    const m = Math.min(1, dt * 3); this.exs += (bx - this.exs) * Math.min(1, dt * 4.5); this.ez = lerp(this.ez, zb, m * .7); this.eq = lerp(this.eq, q, m * .7); this.ey = lerp(this.ey, clamp(((cd ? cd[1] : b.y) - 30) * F * .85, -22, 22), m); this.ex = this.exs - F * this.ez; this.es = this.W / clamp(this.W / 13, 34, 58); this.hz = this.H * .3; this.eh = this.H * this.eq;
  }
  quad(x0, x1, y0, y1) { const c = this.c; if (this.end3) { const n = this.ex + this.F * 1.4, f = x => (x - n) * this.F < 0 ? n : x; if ((x0 - n) * this.F < 0 && (x1 - n) * this.F < 0) return; x0 = f(x0); x1 = f(x1); } c.beginPath(); c.moveTo(this.sx(x0, y0), this.sy(y0, x0)); c.lineTo(this.sx(x1, y0), this.sy(y0, x1)); c.lineTo(this.sx(x1, y1), this.sy(y1, x1)); c.lineTo(this.sx(x0, y1), this.sy(y1, x0)); c.closePath(); c.fill(); }
  // Showdown and the grand final: a packed three-tier stadium under lights. Drawn from y0 (roof) to y1 (fence).
  arena(y0, y1, shift, cx) {
    const { c, W, H } = this, h = y1 - y0; let g = c.createLinearGradient(0, 0, 0, y1); g.addColorStop(0, '#050818'); g.addColorStop(1, '#1b2550'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (this.wx !== 'rain') { c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 40; i++) c.fillRect((i * 137.5) % W, (i * 53.3) % Math.max(8, y0), 1.5, 1.5); }
    c.fillStyle = '#232c4d'; c.beginPath(); c.moveTo(0, y0 + h * .05); c.quadraticCurveTo(W / 2, y0 - h * .08, W, y0 + h * .05); c.lineTo(W, y1); c.lineTo(0, y1); c.fill(); c.strokeStyle = '#c9d4f2'; c.lineWidth = Math.max(2, h * .022); c.beginPath(); c.moveTo(0, y0 + h * .05); c.quadraticCurveTo(W / 2, y0 - h * .08, W, y0 + h * .05); c.stroke();
    const cols = [this.T[0].kit.a, this.T[1].kit.a, this.T[0].kit.b, this.T[1].kit.b, '#e9e4d6', '#8c96b8'], cr = clamp(h * .019, 1.7, 4), st = cr * 2.9, hop = this.cheer != null || this.celOn ? 1 : 0, rows = 14, i0 = Math.floor(shift / st), fr = Math.floor(this.t * 7);
    for (let r = 0; r < rows; r++) { const y = y0 + h * (.13 + r / rows * .84); if (r === 5 || r === 10) { c.fillStyle = '#0d1330'; c.fillRect(0, y - cr * 1.2, W, cr * 1.7); c.fillStyle = '#ffe9a0'; for (let x = 4; x < W; x += 26) c.fillRect(x, y - cr * .6, 12, cr * .5); } for (let i = i0 - 1, x; (x = i * st - shift + (r % 2) * st / 2) < W + st; i++) { const n = Math.abs(i * 73 + r * 131) % 97, yy = y + cr - hop * Math.abs(Math.sin(this.t * 9 + n)) * cr; c.fillStyle = cols[n % 6]; c.fillRect(x - cr, yy, cr * 2, cr * 1.9); c.fillStyle = SKIN; c.fillRect(x - cr * .65, yy - cr * 1.1, cr * 1.3, cr * 1.2); if ((n * 31 + i * 17 + fr * 7) % 263 === 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, yy, cr * 2, 0, 7); c.fill(); } } }
    c.fillStyle = 'rgba(5,8,28,.22)'; c.fillRect(0, y0, W, h);
    const sw = clamp(W * .3, 104, 230), sh = h * .27, sx = clamp(cx, -sw, W + sw) - sw / 2, sy = y0 + h * (this.end3 ? .13 : .5); c.fillStyle = '#05070f'; c.strokeStyle = '#c9d4f2'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(sx, sy, sw, sh, 4); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${sh * .52}px "Lilita One",sans-serif`; c.fillStyle = '#ffd75e'; c.fillText(this.night, sx + sw / 2, sy + sh * .53, sw * .9);
    for (const q of [.04, .27, .73, .96]) { const x = W * q, y = y0 + h * (q > .1 && q < .9 ? -.03 : .03), R0 = h * .42, l = c.createRadialGradient(x, y, 1, x, y, R0); l.addColorStop(0, 'rgba(255,255,240,.95)'); l.addColorStop(.12, 'rgba(255,255,235,.6)'); l.addColorStop(1, 'rgba(255,255,235,0)'); c.fillStyle = l; c.fillRect(x - R0, y - R0, R0 * 2, R0 * 2); c.fillStyle = '#fffdf0'; c.fillRect(x - h * .07, y - h * .02, h * .14, h * .04); }
  }
  // far end of the ground for the behind-your-line camera
  backdrop(wet, hot) {
    const { c, W, H } = this, F = this.F, hz = this.hz, far = F > 0 ? 113 : -13, z = Math.max(8, this.dep(far)), k = this.es * this.ez / z, by = this.sy(30, far), cx = this.sx(far, 30), sh = Math.max(H * .15, 13 * k), w = Math.max(46 * k, W * .3);
    if (this.night) { this.arena(Math.max(H * .02, by - Math.max(H * .26, 17 * k)), by, 5000 - cx, cx); c.fillStyle = '#4aa84a'; c.fillRect(0, by, W, H); } else {
    let g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, wet ? '#5d6b7a' : hot ? '#f08a4b' : '#5cc3e6'); g.addColorStop(1, wet ? '#a9b4bd' : hot ? '#ffd98a' : '#ffe3a8'); c.fillStyle = g; c.fillRect(0, 0, W, H); if (!wet) { c.fillStyle = '#fff3cf'; c.beginPath(); c.arc(W * .82, hz * .35, H * .05, 0, 7); c.fill(); }
    c.fillStyle = '#5a9f7b'; c.beginPath(); c.moveTo(0, by); for (let i = 0; i <= 20; i++) c.lineTo(i / 20 * W, by - H * .1 - Math.sin(i * 1.3 + 1) * H * .014); c.lineTo(W, by); c.fill(); c.fillStyle = '#4aa84a'; c.fillRect(0, by, W, H);
    c.fillStyle = '#3c4660'; c.fillRect(cx - w, by - sh, w * 2, sh); c.fillStyle = '#e8432e'; c.beginPath(); c.moveTo(cx - w * 1.05, by - sh); c.lineTo(cx + w * 1.05, by - sh); c.lineTo(cx + w * .98, by - sh * 1.28); c.lineTo(cx - w * .98, by - sh * 1.28); c.fill();
    const cols = [this.T[0].kit.a, this.T[1].kit.a, this.T[0].kit.b, '#fff6e4', '#ffc629'], cr = Math.max(2.6, sh * .055), hop = this.cheer != null ? 1 : 0; for (let r = 0; r < 5; r++) for (let x = cx - w + cr * 2, i = 0; x < cx + w - cr; x += cr * 3.1, i++) { if (x < -9 || x > W + 9) continue; const n = (i * 73 + r * 131) % 97, y = by - sh * (.9 - r * .145) - hop * Math.abs(Math.sin(this.t * 9 + n)) * cr; c.fillStyle = cols[n % 5]; c.fillRect(x - cr, y, cr * 2, cr * 2); c.fillStyle = SKIN; c.beginPath(); c.arc(x, y - cr * .4, cr * .95, 0, 7); c.fill(); } }
    const ads = [['HOT CHIPS', '#ffc629', INK], ['THE FULL 80', '#e8432e', '#fff'], ['MEAT PIE $6', '#fff6e4', '#b52f20'], ['BIG KEV’S TYRES', INK, '#ffc629']], bh = Math.max(9, 2.2 * k), aw = Math.max(18 * k, 74); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${bh * .7}px "Lilita One",sans-serif`; for (let i = -6; i < 7; i++) { const a = ads[(i + 40) % 4], x0 = cx + (i - .5) * aw; if (x0 > W || x0 + aw < 0) continue; c.fillStyle = a[1]; c.fillRect(x0, by - bh, aw + 1, bh); c.fillStyle = a[2]; c.fillText(a[0], x0 + aw / 2, by - bh * .46, aw * .9); }
  }
  sideBoards() { // advertising boards down each touchline
    const c = this.c, col = ['#ffc629', '#e8432e', '#fff6e4', '#1f7f8c', INK], n = this.ex + this.F * 3; for (const y of [-4, 64]) for (let i = -1; i < 12; i++) { let a = i * 10, b = a + 10; const f = x => (x - n) * this.F < 0 ? n : x; if ((a - n) * this.F < 0 && (b - n) * this.F < 0) continue; a = f(a); b = f(b); const xa = this.sx(a, y), xb = this.sx(b, y), ya = this.sy(y, a), yb = this.sy(y, b), ha = 2 * this.es * this.ez / Math.max(3, this.dep(a)), hb = 2 * this.es * this.ez / Math.max(3, this.dep(b)); c.fillStyle = col[(i + 5) % 5]; c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, yb); c.lineTo(xb, yb - hb); c.lineTo(xa, ya - ha); c.closePath(); c.fill(); }
  }
  draw() {
    const { c, W, H, top, u } = this, S = this.d; c.setTransform(S, 0, 0, S, 0, 0); const sk = this.shake || 0; if (sk) c.translate(Math.sin(this.t * 90) * Math.min(sk * 22, 7), Math.cos(this.t * 77) * Math.min(sk * 16, 5));
    const e3 = this.camera === 'end' && this.P && !this.celOn && !this.still && !['out', 'half', 'full'].includes(this.ev?.type) && !this.sideHold; if (e3 !== !!this.end3) { this.end3 = e3; this.wipe = Math.max(this.wipe || 0, .22); this.exs = null; } if (e3) { const now = performance.now() / 1000; this.aimCam(Math.max(0, Math.min(.1, now - (this.t3 ?? now)))); this.t3 = now; }
    c.save(); const Z = this.zoom || 1; if (Z > 1.01 && this.fz) { const X = this.sx(...this.fz), Y = this.sy(this.fz[1], this.fz[0]) - this.gh * .5; c.translate(W / 2, H * .56); c.scale(Z, Z); c.translate(-lerp(W / 2, X, Math.min(1, (Z - 1) * 3)), -lerp(H * .56, Y, Math.min(1, (Z - 1) * 3))); }
    const wet = this.wx === 'rain', hot = this.wx === 'heat'; if (e3) this.backdrop(wet, hot); else { if (this.night && this.T) this.arena(top * .1, top * .97, 5000 + (this.cam - 50) * u * .55, W / 2 - (this.cam - 26) * u * .55); else {
    let g = c.createLinearGradient(0, 0, 0, top); g.addColorStop(0, wet ? '#5d6b7a' : hot ? '#f08a4b' : '#5cc3e6'); g.addColorStop(1, wet ? '#a9b4bd' : hot ? '#ffd98a' : '#ffe3a8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const par = (this.cam - 50) * u; c.fillStyle = wet ? 'rgba(0,0,0,0)' : '#fff3cf'; c.beginPath(); c.arc(W * .8 - par * .03, top * .3, H * .055, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; for (const [x, y, r] of [[.15, .2, 1], [.55, .12, .8], [1, .26, 1.2]]) { const X = x * W - par * .06; c.beginPath(); c.ellipse(X, top * y, H * .07 * r, H * .02 * r, 0, 0, 7); c.ellipse(X + H * .03, top * y - H * .014, H * .035 * r, H * .024 * r, 0, 0, 7); c.fill(); }
    // hill, trees, stand
    c.fillStyle = '#5a9f7b'; c.beginPath(); c.moveTo(0, top); for (let i = 0; i <= 24; i++) { const x = i / 24 * W; c.lineTo(x, top * (.5 + Math.sin((x + par * .15) / 90) * .05 + Math.sin((x + par * .15) / 37) * .025)); } c.lineTo(W, top); c.fill();
    const base = top * .95, sc = .55, sX = x => W / 2 + (x - 50) * u * sc - par * sc;
    c.fillStyle = '#7dbb55'; c.beginPath(); c.moveTo(0, base); c.lineTo(0, top * .72); c.quadraticCurveTo(W * .5, top * .56, W, top * .72); c.lineTo(W, base); c.fill();
    const s0 = sX(22), s1 = sX(78); c.fillStyle = '#3c4660'; c.fillRect(s0, top * .5, s1 - s0, base - top * .5); c.fillStyle = '#e8432e'; c.beginPath(); c.moveTo(s0 - 14, top * .5); c.lineTo(s1 + 14, top * .5); c.lineTo(s1 + 2, top * .39); c.lineTo(s0 - 2, top * .39); c.fill(); c.fillStyle = '#b52f20'; c.fillRect(s0 - 14, top * .49, s1 - s0 + 28, top * .03);
    const cr = H * .0115, hop = this.cheer != null || this.celOn ? 1 : 0, cols = this.T ? [this.T[0].kit.a, this.T[1].kit.a, this.T[0].kit.b, '#fff6e4', '#ffc629'] : ['#fff'];
    for (let r = 0; r < 5; r++) for (let i = -22; i < 52; i++) { const n = (i * 73 + r * 131 + 9999) % 97; const inS = i > -1.5 && i < 36; if (!inS && n % 3) continue; const x = sX(23 + i * 1.52 + (r % 2) * .76); if (x < -9 || x > W + 9) continue; const y = top * (.58 + r * .066) - hop * Math.abs(Math.sin(this.t * 9 + n)) * cr * 1.2; c.fillStyle = cols[n % 5]; c.fillRect(x - cr, y, cr * 2, cr * 2.2); c.fillStyle = SKIN; c.beginPath(); c.arc(x, y - cr * .5, cr, 0, 7); c.fill(); }
    for (const x of [8, 92]) { const q = sX(x); c.fillStyle = '#4a4f63'; c.fillRect(q - 2, top * .12, 4, base - top * .12); c.fillStyle = '#fffbe8'; c.fillRect(q - H * .035, top * .07, H * .07, top * .1); } }
    // boards
    const bh = top * .13, by = this.sy(-1.4) - bh, ads = [['HOT CHIPS', '#ffc629', INK], ['THE FULL 80', '#e8432e', '#fff'], ['MEAT PIE $6', '#fff6e4', '#b52f20'], ['UP THE GUTS PLUMBING', '#1f7f8c', '#fff'], ['BIG KEV’S TYRES', INK, '#ffc629']]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${bh * .62}px "Lilita One",sans-serif`;
    for (let i = -1; i < 7; i++) { const a = ads[(i + 5) % 5], x0 = this.sx(i * 20 - 5, -4), x1 = this.sx(i * 20 + 15, -4); if (x1 < 0 || x0 > W) continue; c.fillStyle = a[1]; c.fillRect(x0, by, x1 - x0, bh); c.fillStyle = a[2]; c.fillText(a[0], (x0 + x1) / 2, by + bh * .54, (x1 - x0) * .9); }
    // grass
    c.fillStyle = '#4aa84a'; c.fillRect(0, by + bh, W, H); } c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let i = -2; i < 12; i++) { c.fillStyle = i % 2 ? '#58b853' : '#4eae4c'; if (e3) this.quad(i * 10, i * 10 + 10, -4, 64); else this.quad(i * 10, i * 10 + 10, -1.4, 70); } if (e3) this.sideBoards();
    if (this.T) { c.globalAlpha = .8; c.fillStyle = this.T[this.fl ? 1 : 0].kit.a; this.quad(-8, 0, 0, 60); c.fillStyle = this.T[this.fl ? 0 : 1].kit.a; this.quad(100, 108, 0, 60); c.globalAlpha = 1; }
    if (this.night) { const y = e3 ? this.sy(30, this.F > 0 ? 113 : -13) : this.sy(-1.4); c.fillStyle = 'rgba(4,14,52,.24)'; c.fillRect(-W, y, W * 3, H * 2); const l = c.createRadialGradient(W / 2, H * .62, 10, W / 2, H * .62, Math.max(W, H) * .62); l.addColorStop(0, 'rgba(255,255,225,.2)'); l.addColorStop(1, 'rgba(255,255,225,0)'); c.fillStyle = l; c.fillRect(-W, y, W * 3, H * 2); }
    for (let x = 0; x <= 100; x += 10) { const w = x % 50 ? .16 : .3; c.fillStyle = x === 40 || x === 60 ? '#d93a26' : '#fff'; this.quad(x - w, x + w, 0, 60); } c.fillStyle = 'rgba(255,255,255,.75)'; for (let x = 10; x < 100; x += 10) for (const y of [8.8, 17.6, 42.4, 51.2]) this.quad(x - 1.1, x + 1.1, y - .18, y + .18); c.fillStyle = '#fff'; for (const x of [-8, 108]) this.quad(x - .2, x + .2, 0, 60); this.quad(-8, 108, -.4, .2); this.quad(-8, 108, 59.6, 60.5);
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let x = 10; x < 100; x += 10) { if (e3 && this.dep(x) < 4) continue; c.font = `${e3 ? 3.4 * this.es * this.ez / this.dep(x) : this.ky * 7}px "Lilita One",sans-serif`; for (const y of [9, 51]) { if (e3) { c.save(); c.translate(this.sx(x, y), this.sy(y, x)); c.scale(1, .5); c.fillText(x > 50 ? 100 - x : x, 0, 0); c.restore(); } else c.fillText(x > 50 ? 100 - x : x, this.sx(x, y), this.sy(y)); } }
    if (!e3) { const g = this.gh, a = this.sx(50, -1.4), y = this.sy(-1.4) + 3, w = g * .95, H1 = g * 1.75; c.lineJoin = 'round'; c.fillStyle = '#e8432e'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(a - w, y); c.lineTo(a - w, y - H1 * .6); c.quadraticCurveTo(a - w, y - H1, a, y - H1); c.quadraticCurveTo(a + w, y - H1, a + w, y - H1 * .6); c.lineTo(a + w, y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = INK; const v = w * .68; c.beginPath(); c.moveTo(a - v, y); c.lineTo(a - v, y - H1 * .5); c.quadraticCurveTo(a - v, y - H1 * .76, a, y - H1 * .76); c.quadraticCurveTo(a + v, y - H1 * .76, a + v, y - H1 * .5); c.lineTo(a + v, y); c.closePath(); c.fill(); c.font = `${g * .2}px "Lilita One",sans-serif`; c.fillStyle = '#fff'; c.fillText('SHEDS', a, y - H1 * .87); }
    if (!this.P) { c.restore(); return; }
    // things standing on the field, far to near
    const it = this.P.flat().filter(p => !p.hid && !this.wears(p).gone).map(p => [this.key(p.x, p.y), () => this.man(p)]), seen = x => !e3 || this.dep(x) > 2.4, post = (x, y) => () => { if (!seen(x)) return; const X = this.sx(x, y), Y = this.sy(y, x), G = this.gh * (e3 ? this.k3(x, y) * 1.25 : 1), h = G * 2.5; c.fillStyle = INK; c.fillRect(X - 3.5, Y - h, 7, h); c.fillStyle = '#fff'; c.fillRect(X - 2, Y - h + 1.5, 4, h - 2); c.fillStyle = '#ffc629'; c.fillRect(X - 5, Y - G * .7, 10, G * .7); };
    for (const x of [0, 100]) { it.push([this.key(x, 26), post(x, 26)], [this.key(x, 34), post(x, 34)], [this.key(x, 33.9), () => { if (!seen(x)) return; const G = this.gh * (e3 ? this.k3(x, 30) * 1.25 : 1); c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(this.sx(x, 26), this.sy(26, x) - G * 1.05); c.lineTo(this.sx(x, 34), this.sy(34, x) - G * 1.05); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); }]); }
    const b = this.b; if (!b.h) it.push([this.key(b.x, b.y) + .3, () => { if (!seen(b.x)) return; const G = this.gh * (e3 ? this.k3(b.x, b.y) : 1), X = this.sx(b.x, b.y), Y = this.sy(b.y, b.x); c.fillStyle = 'rgba(20,50,20,.35)'; c.beginPath(); c.ellipse(X, Y, 6, 2.5, 0, 0, 7); c.fill(); ball(c, X, Y - b.z * G / 5, G * .13, b.spin || 0); }]);
    const off = (p, y, up, k) => it.push([this.key(p.x, y), () => { if (!seen(p.x)) return; const X = this.sx(p.x, y), h = this.gh * this.k3(p.x, y, .8, 1.1); if (X < -40 || X > W + 40) return; guy(c, X, this.sy(y, p.x), h, { k: this.refk, n: k ? 6 : 1, face: p.face, run: p.mv && !up, ph: p.ph, pose: up ? 'leap' : null }); c.strokeStyle = INK; c.lineWidth = 2; const fx = X + h * .16, fy = this.sy(y, p.x) - h * (up ? 1.0 : .42); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - h * .34); c.stroke(); c.fillStyle = '#ffc629'; c.fillRect(fx, fy - h * .34, h * .22, h * .15); }]);
    if (!this.celOn && !this.rev && this.ev?.type !== 'injury') this.tj.forEach((j, k) => off(j, j.y, this.flag === k, k));
    for (const x of [0, 100]) for (const y of [0, 60]) it.push([this.key(x, y + .1), () => { if (!seen(x)) return; const G = this.gh * (e3 ? this.k3(x, y) : 1), X = this.sx(x, y), Y = this.sy(y, x), w = this.wob && Math.abs(this.wob.x - x) < 1 && this.wob.y === y ? Math.sin(this.t * 26) * 7 : 0; c.strokeStyle = INK; c.lineWidth = 7; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + w, Y - G * .8); c.stroke(); c.strokeStyle = '#e8432e'; c.lineWidth = 4; c.stroke(); }]);
    if (this.fans) for (const f of this.fans) if (this.et > f.t) it.push([this.key(f.x, f.y), () => seen(f.x) && guy(c, this.sx(f.x, f.y), this.sy(f.y, f.x), this.gh * this.k3(f.x, f.y, .8, 1.05), { k: f.k, n: f.n, face: f.face, run: f.mv, ph: f.ph, pose: f.mv ? null : f.medic ? (f.walk ? null : 'crouch') : f.sit ? 'clap' : 'cheer', z: (f.z0 || 0) * this.gh * .3 + (f.mv || f.medic ? 0 : Math.abs(Math.sin(this.t * 7 + f.n)) * (f.sit ? 2 : 9)), t: this.t })]);
    if (this.prop) { const q = this.prop; it.push([this.key(q.x, q.y + .2), () => { const X = this.sx(q.x, q.y), Y = this.sy(q.y, q.x) - q.z * this.gh / 5, L = this.gh * .5 * q.d; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(X - L, Y); c.lineTo(X + L, Y); c.stroke(); c.fillStyle = '#ffc629'; c.beginPath(); c.moveTo(X + L * 1.5, Y); c.lineTo(X + L * .8, Y - 6); c.lineTo(X + L * .8, Y + 6); c.closePath(); c.fill(); c.stroke(); }]); }
    const rf = this.ref; if (!rf.hid) it.push([this.key(rf.x, rf.y), () => { if (!seen(rf.x)) return; const X = this.sx(rf.x, rf.y); guy(c, X, this.sy(rf.y, rf.x), this.gh * this.k3(rf.x, rf.y), { k: this.refk, n: 2, face: rf.face, run: rf.mv, ph: rf.ph, pose: this.refPose || (this.refUp ? 'up1' : null) }); }]);
    if (this.star) { const st = this.star; it.push([this.key(st.x, st.y) + 3, () => { const X = this.sx(st.x, st.y), Y = this.sy(st.y, st.x) - this.gh * .6, R1 = this.gh * (.5 + st.a * 1.7); c.save(); c.globalAlpha = clamp(1.4 - st.a * 2.3, 0, 1); c.beginPath(); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, q = i % 2 ? R1 * .5 : R1; c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q * .85); } c.closePath(); c.fillStyle = '#ffc629'; c.strokeStyle = INK; c.lineWidth = 3; c.fill(); c.stroke(); c.restore(); }]); }
    for (const q of this.conf) it.push([this.key(q.x, q.y), () => { if (!seen(q.x)) return; c.fillStyle = q.c; c.fillRect(this.sx(q.x, q.y), this.sy(q.y, q.x) - q.z * this.gh / 5, 6, 5); }]);
    it.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    if (b.h && !this.mute && !this.rev && seen(b.h.x)) { const p = b.h, t = surname(this.wears(p).n); c.font = '600 14px Rubik,sans-serif'; const w = c.measureText(t).width + 14, X = clamp(this.sx(p.x, p.y), w / 2 + 4, W - w / 2 - 4), Y = this.sy(p.y, p.x) - this.gh * 1.28 * (e3 ? this.k3(p.x, p.y) : 1); c.fillStyle = INK; c.beginPath(); c.roundRect(X - w / 2, Y - 11, w, 22, 11); c.fill(); c.fillStyle = '#fff'; c.fillText(t, X, Y + 1); }
    c.restore(); c.textAlign = 'center'; c.textBaseline = 'middle';
    if (wet) { c.fillStyle = 'rgba(30,45,65,.16)'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(225,238,250,.5)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 90; i++) { const x = (i * 97 + this.t * 60 * (3 + i % 3)) % (W + 40) - 20, y = (i * 53 + this.t * 640) % (H + 30) - 15; c.moveTo(x, y); c.lineTo(x - 4, y + 15); } c.stroke(); }
    if (this.wx === 'wind') { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 7; i++) { const x = (i * 171 + this.t * 330) % (W + 160) - 120, y = H * (.12 + i * .12); c.moveTo(x, y); c.quadraticCurveTo(x + 35, y - 7, x + 70, y); } c.stroke(); }
    if (this.celOn && this.zz) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 5; for (let i = 0; i < 3; i++) { const q = (this.zz * .6 + i / 3) % 1; c.globalAlpha = 1 - q; c.font = `${22 + q * 26}px "Lilita One",sans-serif`; c.strokeText('Z', W / 2 + 24 + q * 50, H * .42 - q * 80); c.fillText('Z', W / 2 + 24 + q * 50, H * .42 - q * 80); } c.globalAlpha = 1; }
    if (this.bub != null && !this.celOn && this.T) { // close-up of the referee with his hand up
      const a = this.bub, q = Math.min(1, a / .25), R0 = clamp(H * .15, 38, 66) * (a > 2.15 ? Math.max(0, (2.4 - a) / .25) : q), X = W - R0 - 14, Y = H - R0 - 14, up = clamp((a - .25) / .3, 0, 1); if (R0 > 2) { c.save(); c.beginPath(); c.arc(X, Y, R0, 0, 7); c.fillStyle = '#4eae4c'; c.fill(); c.save(); c.clip(); const h = R0 * 2; guy(c, X - R0 * .08, Y + R0 * 1.28, h, { k: this.refk, n: 2, face: 1, view: 'f', pose: up ? 'up1' : null, t: this.t }); c.restore(); c.beginPath(); c.arc(X, Y, R0, 0, 7); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.font = `${R0 * .5}px "Lilita One",sans-serif`; c.lineJoin = 'round'; c.lineWidth = R0 * .15; c.strokeText('Last!', X, Y + R0 * .78); c.fillStyle = '#c6f135'; c.fillText('Last!', X, Y + R0 * .78); c.restore(); }
    }
    if (this.wipe) { c.fillStyle = `rgba(255,246,228,${this.wipe * 4})`; c.fillRect(-9, -9, W + 18, H + 18); }
    if (this.rev) { // the big screen
      const q = this.rev, z = clamp(W * .062, 21, 40), y = H - z * 2.5; if (q.n === 2) return this.bigScreen(W, H, q); if (q.n === 1) this.closeUp(W, y, q); c.fillStyle = 'rgba(12,10,26,.9)'; c.fillRect(0, y, W, z * 2.5); c.fillStyle = '#c6f135'; c.fillRect(0, y, W, 4); c.textAlign = 'left'; c.font = `${z * .78}px "Lilita One",sans-serif`; c.fillText('VIDEO REF', 14, y + z * .78); c.fillStyle = '#fff'; c.font = `${z}px "Lilita One",sans-serif`; c.fillText({ held: 'Did he get it down?', touch: 'Was he in touch?', knock: 'Did he lose it?', ground: 'Did he ground it?' }[q.why], 14, y + z * 1.78, W - 28);
      c.textAlign = 'right'; c.font = `${z * .7}px "Lilita One",sans-serif`; c.fillStyle = Math.sin(q.a * 9) > 0 ? '#ffc629' : '#a88a2a'; c.fillText(q.n < 0 ? 'CHECKING' : q.n ? 'CLOSE-UP' : 'REPLAY', W - 14, y + z * .78); c.textAlign = 'center';
    }
    if (this.count != null && !this.rev) { const z = clamp(W * .075, 26, 52), red = this.count === 'SIREN'; c.font = `${z}px "Lilita One",sans-serif`; const w = c.measureText(this.count).width + z * .8; c.fillStyle = red && Math.sin(this.t * 20) > 0 ? '#ffc629' : '#d93a26'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.roundRect(W / 2 - w / 2, 58, w, z * 1.25, 10); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillText(this.count, W / 2, 58 + z * .68); }
    for (const f of this.fx) { const k = f.a < .16 ? f.a / .16 * 1.12 : 1, z = Math.min(W * .15, H * .2, 92); c.save(); c.globalAlpha = f.a > 1.45 ? (1.7 - f.a) * 4 : 1; c.translate(W / 2, H * .3); c.rotate(-.05); c.scale(k, k); c.font = `${z}px "Lilita One",sans-serif`; c.lineJoin = 'round'; c.lineWidth = z * .2; c.strokeStyle = INK; c.strokeText(f.t, 0, 0, W * .9); c.fillStyle = f.kind === 'hit' ? '#ff6a4d' : f.side === 1 ? '#ffffff' : '#ffc629'; c.fillText(f.t, 0, 0, W * .9); c.restore(); }
  }
  man(p) {
    if (this.end3 && this.dep(p.x) < 2.4) return; const X = this.sx(p.x, p.y), Y = this.sy(p.y, p.x), G = this.gh * this.k3(p.x, p.y); if (X < -60 || X > this.W + 60 || Y - G * 1.2 > this.H) return; const view = p.pose === 'down' || p.pose === 'dive' || p.pose === 'fly' ? null : this.view3(p, p.vx || 0, p.vy || 0); const has = this.b.h === p, party = this.cheer === p.s && !p.mv && !p.pose;
    if (has && p.pose !== 'down') { this.c.strokeStyle = '#ffc629'; this.c.lineWidth = 3; this.c.beginPath(); this.c.ellipse(X, Y, G * .36, G * .12, 0, 0, 7); this.c.stroke(); }
    guy(this.c, X, Y, G, { k: this.T[p.s].kit, n: p.i * 3 + p.s, num: this.wears(p).no ?? p.i + 1, view, face: this.end3 && !view ? Math.sign((p.vy || 0) * this.F) || 1 : p.face, run: p.mv, ph: p.ph, lean: p.lean, dazed: p.dazed, z: p.z * G * .3 + (p.pose === 'cheer' || party ? Math.abs(Math.sin(this.t * 8 + p.i)) * this.gh * .2 : 0), pose: p.pose || (party ? 'cheer' : null), ball: has, t: this.t, rot: p.rot });
  }
}

// The season wrap photo: the champions on the dais with the trophy, arch behind, ticker tape everywhere
function trophyShot(kit, name, year, org) {
  const cv = document.createElement('canvas'), W = cv.width = 900, H = cv.height = 540, c = cv.getContext('2d'); let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#080a18'); g.addColorStop(1, '#27324f'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  for (let r = 0; r < 7; r++) for (let i = 0; i < 92; i++) { c.fillStyle = pick([kit.a, kit.b, '#39435f', '#4a5574', '#2b3450']); c.globalAlpha = .6; c.beginPath(); c.arc(i * 10 + (r % 2) * 5, 232 + r * 14, 4.6, 0, 7); c.fill(); } c.globalAlpha = 1;
  for (const [x, y] of [[90, 60], [235, 42], [680, 44], [820, 64]]) { const q = c.createRadialGradient(x, y, 2, x, y, 92); q.addColorStop(0, 'rgba(255,255,240,1)'); q.addColorStop(.14, 'rgba(255,255,240,.75)'); q.addColorStop(1, 'rgba(255,255,240,0)'); c.fillStyle = q; c.fillRect(x - 95, y - 95, 190, 190); }
  const arch = (x, y, w, h, t) => { c.beginPath(); c.moveTo(x - w, y + h); c.lineTo(x - w, y + 90); c.quadraticCurveTo(x - w, y, x - w + 110, y - 14); c.quadraticCurveTo(x, y - 46, x + w - 110, y - 14); c.quadraticCurveTo(x + w, y, x + w, y + 90); c.lineTo(x + w, y + h); c.lineTo(x + w - t, y + h); c.lineTo(x + w - t, y + 132); c.lineTo(x - w + t, y + 132); c.lineTo(x - w + t, y + h); c.closePath(); }; const main = lum3(kit.a) > 200 ? kit.b : kit.a, sec = lum3(kit.a) > 200 ? kit.a : kit.b;
  arch(W / 2, 62, 262, 330, 30); c.fillStyle = main; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#16213f'; c.beginPath(); c.roundRect(W / 2 - 214, 62, 428, 122, 22); c.fill(); c.strokeStyle = sec; c.lineWidth = 5; c.stroke();
  c.font = '54px "Lilita One",sans-serif'; c.fillStyle = '#ffd75e'; c.fillText(org ? 'SHOWDOWN CHAMPIONS' : `${year} PREMIERS`, W / 2, 108, 400); c.font = '32px "Lilita One",sans-serif'; c.fillStyle = '#fff'; c.fillText(org ? `${name.toUpperCase()}, ${year}` : name.toUpperCase(), W / 2, 155, 390); c.fillStyle = '#3d8f45'; c.fillRect(0, 470, W, 70); c.fillStyle = '#1c2f63'; c.fillRect(40, 352, W - 80, 128); c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(40, 352, W - 80, 128);
  const man = (x, y, h, n, pose, f) => guy(c, x, y, h, { k: kit, n, num: n + 1, view: 'f', pose, smile: 1, t: n * .7, face: f || 1 });
  for (let i = 0; i < 9; i++) man(150 + i * 75, 372, 122, i + 3, ['cheer', 'high', 'cheer', 'up1'][i % 4]); for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) man(120 + i * 95, 440, 138, i * 2 + 1, ['cheer', 'flex', 'up1'][i % 3]);
  { const x = W / 2, y = 268; man(x - 74, 446, 146, 8, 'high'); man(x + 74, 446, 146, 6, 'high', -1); const gg = c.createLinearGradient(x - 46, 0, x + 46, 0); gg.addColorStop(0, '#9a6a1c'); gg.addColorStop(.45, '#ffe9a0'); gg.addColorStop(1, '#a8741f'); c.fillStyle = gg; c.strokeStyle = INK; c.lineWidth = 4; // our own cup, or our own shield for Showdown
    if (org) { const sh = q => { c.beginPath(); c.moveTo(x - 58 * q, y - 46 * q); c.quadraticCurveTo(x - 28 * q, y - 40 * q, x, y - 60 * q); c.quadraticCurveTo(x + 28 * q, y - 40 * q, x + 58 * q, y - 46 * q); c.quadraticCurveTo(x + 62 * q, y + 34 * q, x, y + 84 * q); c.quadraticCurveTo(x - 62 * q, y + 34 * q, x - 58 * q, y - 46 * q); c.closePath(); }; sh(1); c.fill(); c.stroke(); sh(.8); c.save(); c.clip(); c.fillStyle = '#127a78'; c.fillRect(x - 60, y - 70, 60, 170); c.fillStyle = '#a3161a'; c.fillRect(x, y - 70, 60, 170); c.fillStyle = '#ffe9a0'; c.fillRect(x - 60, y + 12, 120, 9); c.fillRect(x - 3, y - 70, 6, 170); c.restore(); sh(.8); c.lineWidth = 3; c.stroke(); c.fillStyle = '#fff6e4'; c.beginPath(); c.arc(x, y + 14, 25, 0, 7); c.fill(); c.stroke(); ball(c, x, y + 14, 17, .4); } else {
    for (const q of [-1, 1]) { c.beginPath(); c.ellipse(x + q * 45, y + 6, 19, 25, 0, 0, 7); c.lineWidth = 13; c.strokeStyle = INK; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#e6b949'; c.stroke(); } c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x - 48, y - 40); c.lineTo(x + 48, y - 40); c.quadraticCurveTo(x + 44, y + 42, x + 11, y + 54); c.lineTo(x + 11, y + 76); c.lineTo(x + 34, y + 92); c.lineTo(x - 34, y + 92); c.lineTo(x - 11, y + 76); c.lineTo(x - 11, y + 54); c.quadraticCurveTo(x - 44, y + 42, x - 48, y - 40); c.fill(); c.stroke(); c.save(); c.translate(x, y); c.restore(); ball(c, x, y - 2, 17, .4); } }
  for (let i = 0; i < 8; i++) if (i !== 3 && i !== 4) man(72 + i * 108, 520, 150, i * 3 + 2, ['kneel', 'clap', 'flex', 'kneel'][i % 4], i > 3 ? -1 : 1);
  for (let i = 0; i < 420; i++) { c.save(); c.translate(R() * W, Math.pow(R(), 1.25) * H); c.rotate(R() * 6); c.fillStyle = pick(['#fff', '#fff', '#dfe6f2', '#ffd75e', main, sec]); c.fillRect(-4, -2, rnd(4, 11), rnd(2, 5)); c.restore(); } return cv.toDataURL('image/jpeg', .86);
}
const lum3 = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return .3 * r + .59 * g + .11 * b; };
