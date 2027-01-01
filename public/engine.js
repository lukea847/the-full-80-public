// Match engine. No drawing here: step() returns one play at a time, or a choice for the coach.
// Dice. A head to head game swaps in a shared seed so both phones roll the same numbers.
let RNG = Math.random; const R = () => RNG(), withRng = (g, f) => { const o = RNG; RNG = g; try { return f(); } finally { RNG = o; } };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
const surname = n => { const w = n.split(' '); if (w[w.length - 1] === 'Jr') w.pop(); return w.length > 2 && /^(de|da|van|el|te)$/i.test(w[w.length - 2]) ? w.at(-2) + ' ' + w.at(-1) : w.at(-1); };

const TAC = {
  att: { t: 'Attack on auto', o: { middle: ['Up the middle', 'Props and lock bend the line'], wide: ['Spread it wide', 'Centres, wingers and edges'], spine: ['Ball-playing', '1, 6, 7 and 9 pick the holes'] } },
  def: { t: 'Defence', o: { compress: ['Compress', 'Shuts down the middle, thin on the ball-players'], slide: ['Slide', 'Shuts down the edges, soft up the guts'], rush: ['Rush up', 'Shuts down ball-players, exposed out wide'] } },
  kick: { t: 'Last tackle', o: { bomb: ['Bombs', 'Contest it in the air'], grubber: ['Grubbers', 'Tries and repeat sets'], run: ['Run it', 'Back yourself'] } },
  tempo: { t: 'Tempo', o: { slow: ['Grind', 'Fewer errors, fewer breaks'], mid: ['Balanced', 'Steady as she goes'], fast: ['Up-tempo', 'More breaks, more dropped ball'] } }
};
const BEATS = { compress: 'middle', slide: 'wide', rush: 'spine' }, LOSES = { compress: 'spine', slide: 'middle', rush: 'wide' };
const edge = (att, def) => BEATS[def] === att ? -3 : LOSES[def] === att ? 3 : 0;

// A player's level right now: own rating, less 5 out of position, less tiredness
const fits = (p, i) => i > 12 || p.p.includes(SLOTS[i]), PACK = ['PR', 'HK', 'SR', 'LK'],
  // out of position costs 5, or 10 for a forward in the backs or a back in the pack
  misfit = (p, i) => fits(p, i) ? 0 : p.p.some(x => PACK.includes(x)) === PACK.includes(SLOTS[i]) ? 5 : 10, level = (p, i) => p.gone ? 62 : (p.b ?? p.r) - misfit(p, i) - (100 - (p.e ?? 100)) * .06;
function units(xiii) {
  const r = i => xiii[i].r + (xiii[i].c ? 4 : 0), u = a => avg(a.map(r));
  return { spine: u([0, 5, 6, 8]), middle: u([7, 9, 12]), edge: u([1, 2, 3, 4, 10, 11]), all: u([...Array(13).keys()]) };
}
// Best 13 plus a six-man bench from any pool of players
function pickSide(pool, val = p => p.r, strict = 1) {
  const V = (p, i) => val(p) - misfit(p, i) * strict, left = new Set(pool), xi = Array(13), need = SLOTS.map((p, i) => [i, pool.filter(q => q.p.includes(p)).length]).sort((a, b) => a[1] - b[1]);
  for (const [i] of need) { const q = [...left].sort((a, b) => V(b, i) - V(a, i))[0]; xi[i] = q; left.delete(q); }
  for (let go = 1, n = 0; go && n < 30; n++) { go = 0; for (let i = 0; i < 13; i++) { for (let j = i + 1; j < 13; j++) if (V(xi[i], j) + V(xi[j], i) > V(xi[i], i) + V(xi[j], j) + 1e-6) { [xi[i], xi[j]] = [xi[j], xi[i]]; go = 1; } for (const q of left) if (V(q, i) > V(xi[i], i) + 1e-6) { left.delete(q); left.add(xi[i]); xi[i] = q; go = 1; } } }
  const rest = [...left].sort((a, b) => val(b) - val(a)), bench = [], take = (n, f) => { for (const q of rest.filter(f)) if (n > 0 && bench.length < 6 && !bench.includes(q)) { bench.push(q); n--; } }, fw = q => q.p.some(x => ['PR', 'SR', 'LK'].includes(x));
  take(2, q => q.p.includes('PR')); take(1, q => q.p.includes('HK')); take(2, fw); take(1, q => !fw(q)); take(6, () => true); return { xiii: xi, bench };
}
// Every club's best side from every era. Players you drafted are yours, so they are left out.
const legendCache = {};
function legends(club, taken = []) {
  const key = club + '|' + taken.join(); if (legendCache[key]) return legendCache[key]; const best = {};
  for (const e of [0, 1, 2]) for (const p of SQUADS[club + e] || []) { if (taken.includes(p.n)) continue; const o = best[p.n]; if (!o) best[p.n] = { ...p, p: [...p.p] }; else { o.p = [...new Set([...o.p, ...p.p])]; o.k = Math.max(o.k, p.k); if (p.r > o.r) { o.r = p.r; o.from = p.from; } } }
  return legendCache[key] = pickSide(Object.values(best), p => p.r, 5);
}
const kickerOf = xi => { const f = xi.findIndex(p => p.kk && !p.gone); return f >= 0 ? f : xi.reduce((b, p, i) => !p.gone && p.k > (xi[b].k || 0) ? i : b, 6); };

const mmss = c => `${Math.floor(c + 1e-6)}:${String(Math.floor((c + 1e-6) % 1 * 60)).padStart(2, '0')}`;
const pc = p => `${p < .01 && p > 0 ? '<1' : Math.round(p * 100)}%`, gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.283 * R());
// General plays. lo..hi is the usual metres gained, x the metres shown to the coach.
// e/b/tr are base chances of a knock-on, a line break and a close-range try; bh is the chance of being smashed.
const PLAYS = {
  hit: { t: 'Hit-up', cls: 'middle', lo: 5.5, hi: 12, x: 8, e: .034, b: .029, tr: .118, bh: .05 },
  two: { t: '2 passes wide', cls: 'spine', lo: 3.5, hi: 14.5, x: 10, e: .055, b: .046, tr: .145, bh: .04 },
  spread: { t: 'Spread it', cls: 'wide', lo: 0, hi: 20, x: 15, e: .082, b: .073, tr: .18, bh: .02 },
  scoop: { t: 'Dummy-half scoop', cls: 'middle', lo: 3.5, hi: 11.5, x: 8, e: .02, b: .031, tr: .105, bh: .03 },
  off: { t: 'Offload', cls: 'spine', lo: 2, hi: 14, x: 5, e: .17, b: .15, tr: .27, bh: .02 },
  // bringing a kick back: he has caught it on his feet and has room
  ret: { t: 'Run it himself', cls: 'spine', lo: 7, hi: 16, x: 12, e: .016, b: .03, tr: .1, bh: .035 },
  wing: { t: 'Pass to the winger', cls: 'wide', lo: 6, hi: 18, x: 12, e: .034, b: .042, tr: .12, bh: .03 },
  rspr: { t: 'Spread it wide', cls: 'wide', lo: 2, hi: 21, x: 15, e: .07, b: .068, tr: .15, bh: .02 }
};
// Where the 10-man defensive line stands across the field. 8 and 12 are the markers, 0 is the fullback.
// cards: chance per penalty of a send-off or a bin, and of a professional foul after a line break
const FOUL = { red: .0034, bin: .062, brk: .026 };
const WHY = {
  bin: [['a high shot', 'High shot from {d}! The ref is not happy.'], ['a hip drop tackle', 'Hip drop from {d}. They are looking at this one.'], ['a dangerous lift', '{d} has lifted him past the horizontal!'], ['repeated infringements', 'That is one too many. The ref is calling {d} over.'], ['a late hit', '{d} gets him late, well after the ball had gone.']],
  brk: [['a professional foul', ''], ['holding down after the break', '']],
  red: [['a shoulder to the head', 'Oh no. {d} has caught him flush in the head with the shoulder.'], ['a swinging arm', '{d} swings an arm and gets him high. This looks bad.'], ['a spear tackle', '{d} has dumped him on his head! That is as bad as it gets.']]
};
const DEFY = { 1: 4, 2: 12, 6: 18, 10: 23, 7: 28, 9: 33, 11: 38, 5: 43, 3: 48, 4: 56 };
const lanes = (y, y0) => Object.keys(DEFY).map(Number).sort((a, b) => Math.abs(DEFY[a] + (y0 - DEFY[a]) * .12 - y) - Math.abs(DEFY[b] + (y0 - DEFY[b]) * .12 - y));
const LID = 0.89, LID2 = 0.93; // keeps scoring near 47 points a game: all games, and games where every play is called
const MAN = 5; // what an extra man is worth
const FORM = 1.1; // how much a side's level moves from game to game
const FWD = [7, 9, 10, 11, 12, 8];

// What the weather does. err: handling errors, wide: extra on long passes, high: chance a kick is dropped by the man under it, goal/fg: goal-kicking, skid: grubbers
const WXE = {
  fine: { brk: 1, err: 1, wide: 1, high: .012, goal: 0, fg: 0, skid: 0, tire: 1, note: '' },
  rain: { brk: 0.72, err: 1.28, wide: 1.05, high: .032, goal: .04, fg: .04, skid: .035, tire: 1, note: 'Rain: a bit more dropped ball, grubbers skid on.' },
  wind: { brk: 0.88, err: 1.05, wide: 1.4, high: .1, goal: .08, fg: .07, skid: 0, tire: 1, note: 'Wind: high balls and goals are harder.' },
  heat: { brk: 1, err: 1.08, wide: 1, high: .012, goal: 0, fg: 0, skid: 0, tire: 1.3, note: 'Heat: players tire faster.' }
};
class Match {
  // vs: two human coaches. Each phone puts its own side first; mir marks the phone that is flipped, so coin tosses agree.
  constructor(a, b, coach, vs) {
    this.vs = !!vs; this.mir = vs?.mir ? 1 : 0;
    this.T = [a, b].map(t => { const mk = o => (p, i) => ({ ...p, no: i + o, b: p.r + (t.boost || 0) - (100 - (t.fit?.[p.n] ?? 100)) * .08, e: 100, min: 0, c: t.cap === p.n, kk: t.kicker === p.n }); return { ...t, xiii: t.xiii.map(mk(1)), bench: (t.bench || []).map(mk(14)), ic: 0, last: -9 }; }); this.notes = []; this.wx = 'fine'; this.hurtL = []; this.cards = []; this.binQ = []; this.low = [0, 0]; this.maxDef = [0, 0]; this.ht = null; this.lastPts = 0; this.coach = !!coach; this.ctl = 'every'; this.hist = [[], []]; this.form = [gauss() * FORM, gauss() * FORM]; if (this.mir) this.form.reverse(); this.score = [0, 0]; this.clock = 0; this.half = 1; this.tries = [{}, {}]; this.gk = [{}, {}]; this.fgs = [[], []];
    this.st = [0, 1].map(() => ({ sets: 0, done: 0, m: 0, err: 0, lb: 0, bh: 0, t: 0, g: 0, ga: 0, pt: 0, terr: 0, tk: 0, mt: 0, of: 0, km: 0, pen: 0, cs: 0, fd: 0 }));
    this.asks = 0; this.y = 30; this.state = 'out'; this.poss = this.toss(); this.first = this.poss; this.upkeep();
  }
  toss() { return (R() < .5 ? 0 : 1) ^ this.mir; }
  hum(s) { return this.coach && (this.vs || s === 0) && this.ctl !== 'off'; }
  calc() { this.U = this.T.map(t => units(t.xiii)); }
  upkeep() { // tiredness and interchanges
    if (this.sim) return; // odds are worked out on a copy that must not tire anyone
    const dt = this.clock - (this.lc || 0); this.lc = this.clock;
    this.T.forEach((t, s) => {
      t.xiii.forEach((p, i) => { if (p.gone) { p.e = Math.min(100, p.e + dt * .6); return; } p.e = Math.max(30, p.e - dt * (FWD.includes(i) ? 1.05 : .42) * WXE[this.wx].tire); p.min += dt; p.r = level(p, i); }); t.bench.forEach(p => p.e = Math.min(100, p.e + dt * .6));
      if (t.asub === false || t.ic >= 8 || this.clock - t.last < 3) return;
      let best = null; t.xiii.forEach((p, i) => { if (p.gone || p.e > (FWD.includes(i) ? 68 : 60)) return; t.bench.forEach((q, j) => { if (q.out) return; const g = level(q, i) - p.r; if (fits(q, i) && g > .3 && (!best || g > best.g)) best = { g, i, j }; }); }); if (best) this.swap(s, best.i, best.j);
    }); this.calc();
  }
  swap(s, i, j) { const t = this.T[s]; if (t.ic >= 8 || t.bench[j]?.out || !t.bench[j] || t.xiii[i].gone) return false; const off = t.xiii[i], on = t.bench[j]; t.xiii[i] = on; t.bench[j] = off; on.r = level(on, i); t.ic++; t.last = this.clock; this.notes.push(`${t.name}: ${surname(on.n)} on for ${surname(off.n)}`); return true; }
  // two men on the field change places. Nobody can move a man who is in the bin.
  flip(s, i, j) { const x = this.T[s].xiii; if (x[i].gone || x[j].gone) return false; [x[i], x[j]] = [x[j], x[i]]; return true; }
  gone(s, i) { return !!this.T[s].xiii[i].gone; }
  // ---- cards. About one game in four has a sin bin; about three players a season are sent off across the whole comp.
  foul(s, L, brk) {
    if (this.sim || (this.T[s].dn || 0) > 1) return null; const q = R(), red = !brk && q < FOUL.red; if (!red && q > (brk ? FOUL.brk : FOUL.bin)) return null;
    const i = brk ? pick([0, ...L.slice(0, 3)]) : pick(L.slice(0, 3)), [why, lead] = pick(red ? WHY.red : brk ? WHY.brk : WHY.bin); return { s, i, n: this.T[s].xiii[i].n, red, why, lead: lead.replace('{d}', this.nm(s, i)) };
  }
  // he walks, and the side reshuffles: a second-rower covers his spot unless the bench has someone much better
  card(f) {
    const T = this.T[f.s], at = T.xiii.findIndex(p => p.n === f.n), i = at < 0 ? f.i : at; if (at < 0) { const b = T.bench.findIndex(p => p.n === f.n); if (b >= 0) [T.xiii[i], T.bench[b]] = [T.bench[b], T.xiii[i]]; } // no hiding him on the bench
    const p = T.xiii[i], n = surname(p.n), H = [10, 11].includes(i) ? i : [11, 10].filter(h => !T.xiii[h].gone).sort((a, b) => level(T.xiii[b], i) - level(T.xiii[a], i))[0], cov = H === i ? null : T.xiii[H];
    if (cov) { T.xiii[i] = cov; T.xiii[H] = p; cov.r = level(cov, i); } p.gone = f.red ? 2 : 1; p.r = level(p, H); T.dn = (T.dn || 0) + 1; const men = 13 - T.dn;
    this.cards.push({ s: f.s, n: p.n, red: f.red ? 1 : 0, why: f.why, at: Math.max(1, Math.ceil(this.clock)) });
    if (f.red) { this.hurtL.push({ s: f.s, n: p.n, r: p.b, w: f.why, wk: Math.round(rnd(2, 5)), sus: 1 }); p.out = 'Sent off'; } else this.binQ.push({ s: f.s, n: p.n, i, back: this.clock + 10 });
    if (cov && T.asub !== false) { const j = this.fitBench(f.s, i)[0]; if (j != null && level(T.bench[j], i) > cov.r + 3) this.swap(f.s, i, j); } this.calc();
    return { type: 'card', side: this.poss, hs: f.s, who: i, hole: H, red: f.red ? 1 : 0, off: { n: p.n, no: p.no }, cov: cov && { n: cov.n, no: cov.no }, x0: this.pos, y0: this.y, txt: f.red ? `${n} is SENT OFF for ${f.why}! ${T.name} play on with ${men} men to the end.` : `${n} is in the sin bin for ${f.why}. ${T.name} are down to ${men} men for ten minutes.` };
  }
  binBack() {
    const q = this.binQ.shift(), T = this.T[q.s], x = T.xiii, H = x.findIndex(p => p.n === q.n), p = x[H]; p.gone = 0; T.dn--; let i = H; p.r = level(p, H);
    if (q.i !== H && !x[q.i].gone && level(p, q.i) + level(x[q.i], H) > p.r + x[q.i].r - .01) { i = q.i; [x[i], x[H]] = [x[H], x[i]]; x[H].r = level(x[H], H); p.r = level(p, i); } this.calc();
    return { type: 'binback', side: this.poss, hs: q.s, who: i, hole: H, on: 1, big: `Back to ${13 - T.dn}`, txt: `${surname(p.n)} has done his ten minutes. ${T.name} are back to ${13 - T.dn} men.` };
  }
  // ---- injuries. Head knocks are the most common, and three in four are cleared to play on.
  fitBench(s, i) { const t = this.T[s]; return t.bench.map((q, j) => [j, level(q, i)]).filter(([j]) => !t.bench[j].out).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
  maybeHurt(s, c, tk, smash) {
    if (this.sim || this.wait) return; let hs = s, i = c; if (R() < .35 && tk != null) { hs = 1 - s; i = tk; } if (R() > (smash ? .05 : .0044) || !this.fitBench(hs, i).length) return;
    const p = this.T[hs].xiii[i]; let inj; if (R() < (smash ? .85 : .6)) inj = { hia: 1, cat: R() < .75 ? 2 : 1, w: 'head knock' }; else { let q = R() * NIGGLE.reduce((a, x) => a + x[3], 0); const k = NIGGLE.find(x => (q -= x[3]) < 0) || NIGGLE[0]; inj = { w: k[0], wk: R() < k[4] ? 0 : Math.round(rnd(k[1], k[2])) }; }
    this.wait = () => this.injury(hs, i, p, inj);
  }
  injury(hs, i, p, inj) {
    i = this.T[hs].xiii.indexOf(p); if (i < 0) { this.hurtL.push({ s: hs, n: p.n, r: p.b, w: inj.w, hia: inj.hia, cat: inj.cat, wk: inj.hia ? (inj.cat === 2 ? 0 : 1) : inj.wk }); p.out = 'Out'; return this.next(); } // already off
    const n = surname(p.n), T = this.T[hs], hia = inj.hia, x = { s: hs, n: p.n, r: p.b, w: inj.w, hia, cat: inj.cat, wk: hia ? (inj.cat === 2 ? 0 : 1) : inj.wk }; this.hurtL.push(x); this.tick(.4);
    const txt = hia ? pick([`${n} has taken a head knock. He is up and walking off with the doctor for an HIA.`, `The doctor wants a look at ${n}. He leaves the field for a head injury assessment.`]) : say('hurt', { n, w: inj.w, T: T.name });
    let list = this.fitBench(hs, i); const sub = j => { const on = T.bench[j]; T.xiii[i] = on; T.bench[j] = p; p.out = hia ? 'HIA' : inj.w; on.r = level(on, i); this.notes.push(`${T.name}: ${surname(on.n)} on for ${n}`); if (hia) (this.hiaQ ||= []).push({ s: hs, i, p, on, cat: inj.cat, back: this.clock + 10 }); this.calc(); };
    if (this.hum(hs)) this.wait = () => { i = T.xiii.indexOf(p); if (i < 0) { p.out = 'Out'; return this.next(); } list = this.fitBench(hs, i); if (!list.length) return this.next(); const men = list.map(j => T.bench[j]); this.wait = j => { const on = T.bench.indexOf(men[list.indexOf(+j)] || men[0]); i = T.xiii.indexOf(p); if (i < 0) p.out = 'Out'; else sub(on >= 0 ? on : this.fitBench(hs, i)[0]); return this.next(); }; return { type: 'choice', by: hs, rep: 1, slot: i, off: p.n, inj: x, q: `Replace ${n}`, sub: '', o: list.map(j => ({ k: String(j), n: T.bench[j].n, p: T.bench[j].p, r: Math.round(level(T.bench[j], i)), e: T.bench[j].e, oop: !fits(T.bench[j], i), rows: [] })) }; }; else sub(list[0]);
    return { type: 'injury', side: this.poss, hs, who: i, off: { n: p.n, no: p.no }, x0: this.pos, y0: this.y, hia, txt };
  }
  // ten minutes of game time later: category 2 comes back on, category 1 is finished for the night
  hiaBack() {
    const q = this.hiaQ.shift(), T = this.T[q.s], n = surname(q.p.n), ok = q.cat === 2, base = { type: 'hiares', side: this.poss, hs: q.s, ok, who: q.i }; if (!ok) { q.p.out = 'Out'; return { ...base, big: 'Category 1', txt: `HIA result: category 1. ${n} takes no further part and stands down for 11 days.` }; }
    q.p.out = null; const j = T.bench.indexOf(q.p), on = T.xiii[q.i] === q.on && !q.on.gone; if (on && j >= 0) { T.xiii[q.i] = q.p; T.bench[j] = q.on; q.p.r = level(q.p, q.i); this.calc(); }
    return { ...base, on, big: 'Passed his HIA', txt: on ? `HIA result: category 2. ${n} has passed his tests and is back on for ${surname(q.on.n)}.` : `HIA result: category 2. ${n} has passed his tests and is available on the bench.` };
  }
  track() { const d = this.score[0] - this.score[1]; this.maxDef[0] = Math.max(this.maxDef[0], -d); this.maxDef[1] = Math.max(this.maxDef[1], d); const sg = Math.sign(d); if (sg !== this.sg) { this.sg = sg; this.lastPts = this.clock; } }
  diff(s, cls) {
    const a = this.T[s], d = this.T[1 - s], u = this.U[s], v = this.U[1 - s], w = { middle: 'middle', wide: 'edge', spine: 'spine' }[cls || a.tac.att];
    const A = u[w] * .55 + u.all * .45, D = v.all * .6 + v.middle * .4;
    const gap = this.score[1 - s] - this.score[s], calm = this.maxDef[s] >= 17 && gap < (this.maxDef[s] > 22 ? 19 : 13) ? (this.maxDef[s] > 22 ? 13 : (this.maxDef[s] - 14) * .6) : 0;
    return -calm * .8 + ((d.dn || 0) - (a.dn || 0)) * MAN + clamp((this.form[s] - this.form[1 - s]) + (A - D - (this.vs ? 0 : s ? -1 : 1) * (this.coach && this.ctl === 'every' ? 1.6 : .8)) * .85 + edge(cls || a.tac.att, d.tac.def), -13, 13);
  }
  nm(s, i) { return surname(this.T[s].xiii[i].n); }
  tick(m) { this.clock += m; const q = this.st[this.poss]; q.pt += m; if (this.pos > 50) q.terr += m; }
  get lim() { return this.half === 1 ? 40 : 80; }
  newSet(s, pos, y) { this.kr = null; this.poss = s; this.pos = clamp(pos, 4, 96); this.tk = 0; this.autoSet = false; this.hist[s] = []; this.prev = null; this.prevOK = false; if (y != null) this.y = y; this.st[s].sets++; this.setDone = false; this.tap = false; }
  complete(s) { if (!this.setDone) { this.setDone = true; this.st[s].cs++; } }
  // the man who starts the next set with a play-the-ball: a tackled kick returner, or a forward at a handover
  starts(i, hand) { this.prev = this.lastC = i; this.prevOK = true; this.hand = !!hand; }
  fielded(c) { this.kr = c; this.prev = null; this.prevOK = false; }
  handover(pos, y) { this.turnover(pos, y); this.starts(pick([7, 9, 12]), true); }
  turnover(pos, y) { this.newSet(1 - this.poss, 100 - pos, y); }
  play(o) {
    const fs = this.fs, tap = this.tap, hand = this.hand, kr = this.kr != null ? 1 : 0; this.fs = this.tap = this.hand = false; this.kr = null;
    if (o.type === 'try' || o.try) { const c = rollCel(), who = this.nm(this.poss, o.to ?? o.who); o.cel = c.k; o.celTxt = c.t(who); }
    return { kr, scrum: fs, tap, hand, side: this.poss, x0: this.px ?? this.pos, y0: this.py ?? this.y, tk: this.tk, ...o };
  }
  addTry(c) {
    const s = this.poss, t = this.tries[s], n = this.T[s].xiii[c].n; t[n] = (t[n] || 0) + 1;
    this.score[s] += 4; this.st[s].t++; this.complete(s); this.state = 'conv'; this.tryY = this.y; this.pos = 100;
  }
  step(ans) {
    const c0 = this.clock, h0 = this.half, p = this.next(ans); if (!this.sim) this.track(); if (p) { p.c0 = p.type === 'half' || p.type === 'full' ? this.lim2(h0) : c0; p.c1 = Math.max(p.c0, this.clock);
      // sir 1: the siren sounds on this one. sir 2: it has already gone. A play that runs the clock out but leaves the ball live ends right on time, and the siren comes next.
      if (this.sir) { p.sir ??= this.sir; this.sir = 2; } else if (!this.gp && h0 === this.half && this.clock >= this.lim && !['choice', 'injury', 'card', 'binback'].includes(p.type)) { if (this.state === 'live' && !this.ext && p.c0 < this.lim) p.c1 = this.lim; else { p.sir = 1; this.sir = 2; if (p.c0 < this.lim) p.c1 = Math.max(p.c1, this.lim + (this.lim - p.c0) * .7); } }
      p.fl = h0 === 2; p.h = h0; if (p.type === 'choice' && !p.rep && !p.live && !['kickoff', 'dropout', 'drop20'].includes(this.state)) p.at = { side: this.poss, x: this.pos, y: this.y, fs: !!this.fs, kr: this.kr, ptb: this.prevOK && !this.tap ? this.lastC : null, fl: h0 === 2 }; } return p; }
  lim2(h) { return this.gp ? this.clock : h === 1 ? 40 : 80; }
  next(ans) {
    if (this.over) return null;
    if (this.wait) { const w = this.wait; this.wait = null; return w(ans); }
    this.upkeep();
    if (this.state === 'out') { this.state = 'kickoff'; return { type: 'out', big: this.half === 1 ? '' : 'Second half', txt: this.half === 1 ? `${pick(SAY.lines[this.wx])} Here come the teams!` : 'They have changed ends. Second forty coming up.' }; }
    if (this.state === 'break') { this.state = 'out'; if (this.coach) return { type: 'interval', txt: this.htxt }; return this.next(); }
    if (this.gp) { if (this.score[0] !== this.score[1]) { this.over = true; return { type: 'full', big: 'Full-time', txt: 'Golden point drama! What a finish.' }; } if (this.clock >= 90 && !this.final) { this.over = true; return { type: 'full', big: 'Full-time', txt: 'Ten more minutes and nobody could find a point. It is a draw.' }; } }
    if (this.state === 'conv') return this.goal('conv');
    // The siren doesn't stop play. If the ball is live, they play on until the next tackle, error or score. Only a penalty extends it.
    if (!this.gp && !this.ext && !this.sir && this.clock >= this.lim && this.state === 'live') this.sir = 1;
    if (!this.gp && this.clock >= this.lim && !this.ext && !(this.state === 'live' && (this.sir === 1 || this.kr != null))) {
      this.sir = 0;
      if (this.half === 1) {
        this.ht = [...this.score]; this.half = 2; this.clock = 40; this.lc = 40; this.T.forEach(t => [...t.xiii, ...t.bench].forEach(p => p.e = Math.min(100, p.e + 12))); this.state = 'break'; this.poss = 1 - this.first; const o = this.T[1], old = o.tac.att;
        let txt = 'Oranges are out. Time to talk.';
        if (!this.vs && this.score[1] <= this.score[0] && R() < .75) { const d = this.T[0].tac.def; if (BEATS[d] === old || R() < .4) { o.tac = { ...o.tac, att: LOSES[d] }; txt = `${o.name} look like they'll go ${{ middle: 'up the middle', wide: 'out wide', spine: 'through their ball-players' }[o.tac.att]} after the break.`; } }
        this.htxt = txt; return { type: 'half', big: 'Half-time', txt: `Half-time. ${this.T[0].name} ${this.score[0]}, ${this.T[1].name} ${this.score[1]}.` };
      }
      if (this.score[0] !== this.score[1]) { this.over = true; return { type: 'full', big: 'Full-time', txt: `${this.T[0].name} ${this.score[0]}, ${this.T[1].name} ${this.score[1]}.` }; }
      this.gp = true; this.state = 'kickoff'; this.poss = this.toss(); return { type: 'gp', big: 'Golden point', txt: `All square after 80. ${this.T[this.poss].name} will receive. Next score wins it.` };
    }
    if (this.hiaQ?.length && !this.sim && this.clock >= this.hiaQ[0].back && !this.sir && this.state === 'live' && !this.fs && !this.tap && this.kr == null) return this.hiaBack();
    if (this.binQ?.length && !this.sim && this.clock >= this.binQ[0].back && !this.sir && this.state === 'live' && !this.fs && !this.tap && this.kr == null) return this.binBack();
    if (this.state === 'scrum') return this.scrum();
    if (this.state === 'tap20') { this.state = 'live'; this.pos = 20; this.y = 30; this.tk = -1; this.prev = null; this.prevOK = false; this.tap = true; return { type: 'mark', side: this.poss, x0: 20, x1: 20, y1: 30, txt: `${this.T[this.poss].name} restart with a tap on the 20. Seven tackles.` }; }
    if (['kickoff', 'dropout', 'drop20'].includes(this.state)) return this.restart(this.state);
    return this.tackle();
  }
  // Kick-offs (halfway), goal-line drop-outs and 20 m drop-outs. poss is the side receiving; the other side kicks.
  shortOdds(K) { const win = clamp(.21 + (this.U[K].edge - this.U[1 - K].edge) * .008 + (this.T[K].xiii[6].r - 87) * .004, .08, .34), pen = .09; return { win, pen, lose: 1 - win - pen }; }
  restart(kind, how) {
    const s = this.poss, K = 1 - s, base = { kickoff: 50, dropout: 0, drop20: 20 }[kind], q = this.shortOdds(K), good = clamp(.5 + (this.T[K].xiii[kickerOf(this.T[K].xiii)].r - 87) * .012, .25, .75), m = this.score[K] - this.score[s], late = this.clock > 68;
    if (!how && this.hum(K))
      return this.ask({ kickoff: 'Your kick-off', dropout: 'Goal-line drop-out', drop20: '20-metre drop-out' }[kind], `${this.clockText()}, you ${this.scoreLine()}`, [{ k: 'long', t: 'Kick it long', who: kind === 'dropout' ? 'Clear the danger' : 'Pin them back', rows: [[{ kickoff: 'Held inside 25', dropout: 'Out past 40', drop20: 'Held in own half' }[kind], good]] }, { k: 'short', t: kind === 'kickoff' ? 'Short kick-off' : 'Short drop-out', who: 'Just over 10 m, and contest it', rows: [['Win it', q.win], ['Lose it', q.lose], ['Out or short', q.pen]] }], a => this.restart(kind, a), '', undefined, K);
    how ??= R() < (kind === 'dropout' ? (m < 0 && late ? .5 : .12) : m < 0 && this.clock > 73 ? .6 : .02) ? 'short' : 'long';
    this.state = 'live'; const y = rnd(14, 46), hf = pick([5, 6]), pr = pick([7, 9]); const ev = o => ({ type: 'kickoff', kind, side: s, k0: 100 - base, y1: y, how, ...o }); const nk = this.nm(K, kickerOf(this.T[K].xiii));
    if (how === 'long') {
      const dr = WXE[this.wx].high * .7; if (R() < dr) { const at = kind === 'kickoff' ? rnd(12, 20) : kind === 'dropout' ? rnd(44, 55) : rnd(28, 42); this.newSet(K, 100 - at, clamp(y, 18, 42)); this.st[s].err++; this.state = 'scrum'; this.tick(.3); return ev({ via: hf, who: pr, cx: at, x1: at, drop: 1, big: 'Dropped it!', txt: `${this.nm(s, hf)} drops it${this.wx === 'wind' ? ' as the wind grabs it' : this.wx === 'rain' ? ' in the wet' : ''}! Scrum, ${this.T[K].name} feed.` }); }
      const g = R() < good, end = kind === 'kickoff' ? (g ? rnd(16, 25) : rnd(25, 35)) : kind === 'dropout' ? (g ? rnd(46, 60) : rnd(60, 71)) : (g ? rnd(32, 50) : rnd(50, 60)); this.newSet(s, end, y); this.starts(pr); this.tk = 1; this.tick(.4);
      return ev({ via: hf, who: pr, cx: Math.max(5, end - rnd(9, 14)), x1: end, txt: say('kret', { p: this.nm(s, hf), n: this.nm(s, pr), m: this.whereTo() }) });
    }
    let r = R(); const land = 100 - base - rnd(10.5, 14); this.tick(.3);
    if ((r -= q.win) < 0) { const w = pick([1, 2, 3, 4, 10, 11].filter(i => !this.gone(K, i))); this.newSet(K, 100 - land, y); this.starts(w); this.tk = 1; return ev({ won: 1, who: w, cx: land, x1: land, txt: `Short ${kind === 'kickoff' ? 'kick-off' : 'drop-out'}, and ${this.nm(K, w)} wins it back!`, big: 'Won it back!' }); }
    if ((r -= q.pen) < 0) { // out on the full or under 10 m: a play-the-ball 10 m from the line of the kick and 10 m in from touch
      const full = R() < .5, x = full ? land : 100 - base - rnd(6, 8.6), p = ev({ bad: full ? 1 : 2, who: 0, cx: x, x1: x, big: full ? 'Out on the full!' : 'Not 10!', txt: `${nk} ${full ? 'puts it out on the full' : 'does not get it 10 metres'}. Play-the-ball to ${this.T[s].name}, 10 metres from where it was kicked.` });
      this.newSet(s, 90 - base, y < 30 ? 10 : 50); this.starts(pick([7, 9, 12]), true); return p; }
    const w = pick([1, 2, 4, 10, 11, 7].filter(i => !this.gone(s, i))); this.newSet(s, land, y); this.starts(w); this.tk = 1; return ev({ who: w, cx: land, x1: land, txt: `They go short, but ${this.nm(s, w)} is up to the task.` });
  }
  scrum() { // Law 12: at least 20 m in from touch and 10 m off the goal line, and the next tackle is a zero tackle
    const steal = R() < .002; if (steal) this.turnover(this.pos, this.y); this.state = 'live'; const s = this.poss; this.pos = clamp(this.pos, 10, 90); this.y = clamp(this.y, 18, 42); this.tick(.25); this.fs = true; this.tk = -1; this.prevOK = false; this.prev = null;
    return { type: 'scrum', side: s, x0: this.pos, y0: this.y, big: steal ? 'Against the feed!' : '', txt: steal ? `${this.T[s].name} win it against the feed!` : say('scrum', { T: this.T[s].name, n: this.nm(s, 6) }) };
  }
  // Penalty: tap it, kick for touch (then a tap 10 m in from touch), or take the two from inside 50
  penalty(pos, y) { this.pos = pos; this.y = clamp(y, 4, 56); this.tk = 0; this.tap = true; this.prev = null; this.prevOK = false; this.st[this.poss].pen++; if (this.clock >= this.lim) this.ext = true; this.wait = () => this.penChoice(); }
  touchOdds() { return clamp(.93 + (this.T[this.poss].xiii[6].r - 87) * .005, .82, .98); }
  penChoice() {
    const s = this.poss, T = this.T[s], human = this.hum(s) && !this.autoSet, m = this.score[s] - this.score[1 - s], two = this.pos >= 50, act = a => { if (a === 'two') { this.ext = false; return this.goal('pen'); } if (a === 'touch') return this.touchKick(); this.state = 'live'; return this.tackle(); };
    if (human) {
      const o = [{ k: 'tap', t: 'Tap and go', who: 'Play it from here', rows: [['Try this set', this.setOdds()]] }];
      if (this.pos < 88) { const to = Math.min(this.pos + 32, 90), p0 = this.pos, y0 = this.y; this.pos = to; this.y = this.y < 30 ? 9 : 51; const t = this.setOdds(); this.pos = p0; this.y = y0; o.push({ k: 'touch', t: 'Kick for touch', who: `Tap again about ${Math.round(100 - to)} m out`, rows: [['Finds touch', this.touchOdds()], ['Then a try', t]] }); }
      if (two) o.push({ k: 'two', t: 'Take the two', who: `${T.xiii[kickerOf(T.xiii)].n}, ${Math.round(100 - this.pos)} m out`, rows: [['Goal', this.goalOdds('pen')], ['Miss', 1 - this.goalOdds('pen')]] });
      return this.ask('Penalty to you', `${this.clockText()}, ${this.where()}, you ${this.scoreLine()}`, o, act);
    }
    const g = two ? this.goalOdds('pen') : 0; if (two && ((this.gp && g > .8 && R() < .5) || (this.ext && m <= 0 && m >= -2) || (g > .6 && m >= -2 && m <= 6 && R() < .4))) return act('two');
    return act(this.pos < 74 ? 'touch' : 'tap');
  }
  touchKick() {
    const s = this.poss, n = this.nm(s, 6), far = this.y < 30, x0 = this.pos, y0 = this.y, g = rnd(24, 40), to = Math.min(x0 + g, 90), ok = R() < this.touchOdds(); this.tick(.25); this.st[s].km += to - x0;
    const p = { type: 'pkick', side: s, who: 6, x0, y0, x1: to, y1: ok ? (far ? -1.5 : 61.5) : (far ? 7 : 53), ok, txt: ok ? `${n} finds touch ${Math.round(100 - to)} metres out. Tap to come.` : `${n} misses touch! That is a let-off.` };
    if (ok) { this.pos = to; this.y = far ? 9 : 51; this.tk = 0; this.tap = true; this.state = 'live'; } else { this.ext = false; this.turnover(to, far ? 7 : 53); this.fielded(0); p.up = 1; } return p;
  }
  goalOdds(kind) { const s = this.poss, k = kickerOf(this.T[s].xiii), y = kind === 'conv' ? clamp(this.tryY, 4, 56) : this.y; const D = kind === 'conv' ? 0 : Math.max(0, 100 - this.pos - 26); return clamp((this.T[s].xiii[k].k || 60) / 100 + .1 - Math.abs(y - 30) * .0075 - D * .016 - WXE[this.wx].goal, .05, .97); }
  goal(kind) {
    const s = this.poss, k = kickerOf(this.T[s].xiii), y = kind === 'conv' ? clamp(this.tryY, 4, 56) : this.y, p = this.goalOdds(kind), ok = R() < p, x = kind === 'conv' ? 78 : Math.min(this.pos, 88);
    const gn = this.T[s].xiii[k].n, G = this.gk[s][gn] ??= [0, 0]; G[1]++; if (ok) G[0]++; this.st[s].ga++; if (ok) { this.score[s] += 2; this.st[s].g++; }
    if (kind !== 'conv') this.tick(.8);
    let end = '', up; if (kind === 'conv' || ok) this.state = 'kickoff'; else if (R() < .5) { this.state = 'drop20'; end = ' It goes dead, so it is a drop-out from the 20.'; } else { this.turnover(94, 30); this.fielded(0); up = 1; }
    return { type: 'goal', side: s, who: k, up, x0: x, y0: y, ok, txt: ok ? say('goal', { n: this.nm(s, k) }) : say('miss', { n: this.nm(s, k) }) + end };
  }
  ask(q, sub, o, fn, note = '', last, by = this.poss) { this.asks++; this.wait = fn; return { type: 'choice', by, q, sub, o, note, last, tk: this.tk }; }
  // ---- odds: the numbers shown to the coach are the ones the dice use
  fresh(k) { // defenders learn: repeats get harder, hit-ups open up the ball movement
    const h = this.hist[this.poss], rep = h.slice(-3).filter(x => x === k).length, set = k === 'spread' || k === 'two' ? h.slice(-2).filter(x => x === 'hit' || x === 'scoop').length : 0;
    return set * 1.5 - rep * 1.5 + (this.fs && (k === 'spread' || k === 'two') ? 1.6 : 0);
  }
  got(i, s = this.poss) { return this.tries[s][this.T[s].xiii[i].n] || 0; }
  marked(i) { return R() < [0, 0, .48, .62, .66, .72][Math.min(this.got(i), 5)]; }
  // choose the runners and the shape for a play. A man on a hat-trick gets extra attention.
  mk(k) { let o; for (let t = 0; t < 7; t++) { o = this.mk1(k); if (!this.marked(o.c)) break; } return o; }
  mk1(k) {
    const pv = this.prev, y0 = this.y, fs = this.fs, dh = fs ? 6 : pv === 8 ? 12 : 8, ok = a => a.filter(i => i !== pv && i !== dh && !this.gone(this.poss, i)), o = { k, dh, ch: [] };
    let dir = y0 < 22 ? 1 : y0 > 38 ? -1 : R() < .5 ? -1 : 1; const half = fs ? 5 : dir < 0 ? 6 : 5, other = fs ? 0 : 11 - half, lead = pv === half ? other : half, sr = dir < 0 ? 10 : 11, ce = dir < 0 ? 2 : 3, wg = dir < 0 ? 1 : 4;
    if (k === 'hit') { o.c = pick(fs ? [2, 3, 2, 3, 0] : ok([7, 9, 7, 9, 12, 10, 11])); dir = R() < .5 ? -1 : 1; o.y = y0 + dir * rnd(3, 7); o.say = `${this.nm(this.poss, o.c)} one-out`; }
    if (k === 'scoop') { o.c = dh; o.y = y0 + (R() < .5 ? -1 : 1) * (fs ? rnd(8, 12) : rnd(3, 8)); o.say = fs ? `${this.nm(this.poss, dh)} goes himself` : `${this.nm(this.poss, dh)} from the ruck`; }
    if (k === 'two') { o.ch = [lead]; o.shape = pick(['lead', 'back', 'lead']); if (o.shape === 'back' && pv !== 0) { o.c = 0; o.decoy = fs ? ce : ok([sr, 12, 7])[0]; } else if (fs) { o.c = pick([2, 3, 2, 3, wg]); o.decoy = [2, 3].find(i => i !== o.c); } else { o.c = pick(ok([sr, sr, 12, 7, lead === half ? other : 0, lead === half ? other : 0])); o.decoy = ok([12, 7, 9, 0]).find(i => i !== o.c); } o.y = y0 + dir * rnd(12, 18); o.say = o.shape === 'back' && o.c === 0 ? `Out the back to ${this.nm(this.poss, 0)}` : `${this.nm(this.poss, o.c)} on a hard line`; }
    if (k === 'spread') {
      const c = pv === wg ? ce : R() < .62 ? wg : ce; o.c = c === pv ? wg : c; o.shape = pv === 0 ? 'hands' : pick(['block', 'block', 'cutout', 'hands']); o.decoy = fs ? (o.c === ce ? null : ce) : ok([sr, 12])[0];
      o.ch = o.shape === 'block' ? [lead, 0, ...(o.c === wg && pv !== ce && R() < .5 ? [ce] : [])] : o.shape === 'cutout' ? [lead, ...(lead === half && pv !== other ? [other] : [0].filter(i => i !== pv))] : [lead, ...(o.c === wg && pv !== ce ? [ce] : pv !== 0 ? [0] : [])];
      o.y = dir < 0 ? rnd(4, 13) : rnd(47, 56); o.say = `${{ block: 'Block play', cutout: 'Cut-out ball', hands: 'Through the hands' }[o.shape]} to ${this.nm(this.poss, o.c)}`;
    }
    if (this.kr != null) { // off a kick: back himself, find the winger, or go through the hands to the far side
      const c = o.dh = this.kr, near = y0 < 30 ? 1 : 4, far = 5 - near, s = y0 < 30 ? 1 : -1; o.shape = 'hands'; if (k === 'ret') { o.c = c; o.y = y0 + (y0 < 12 ? 1 : y0 > 48 ? -1 : R() < .5 ? -1 : 1) * rnd(4, 11); o.say = `${this.nm(this.poss, c)} backs himself`; }
      else if (k === 'wing') { const w = c === 0 ? (Math.abs(y0 - 30) < 6 ? pick([1, 4]) : near) : 0; o.c = w; o.y = c === 0 ? (w === 1 ? rnd(4, 11) : rnd(49, 56)) : y0 + s * rnd(9, 14); if (Math.abs(o.y - y0) < 7) o.y = y0 + s * rnd(8, 12); o.say = `Give it to ${this.nm(this.poss, w)}`; }
      else { o.c = R() < .6 ? far : far === 1 ? 2 : 3; o.ch = [s > 0 ? 5 : 6]; o.y = s > 0 ? rnd(44, 55) : rnd(5, 16); o.say = `Through the hands to ${this.nm(this.poss, o.c)}`; }
    }
    if (k === 'off') { o.from = pv; o.dh = pv; o.c = pick([10, 11, 6, 5, 0, 12].filter(i => i !== pv && !this.gone(this.poss, i))); o.y = y0 + (R() < .5 ? -1 : 1) * rnd(3, 8); }
    if (o.y < 4 || o.y > 56) o.y = clamp(2 * y0 - o.y, 4, 56); return o;
  }
  odds(o) {
    const s = this.poss, P = PLAYS[o.k], tempo = { slow: -1, mid: 0, fast: 1 }[this.T[s].tac.tempo], d = clamp(this.diff(s, P.cls) + this.fresh(o.k) + (this.T[s].xiii[o.c].r - this.U[s].all) * .15, -13, 13);
    const pen = o.k === 'off' ? 0 : .028, err = clamp((P.e + tempo * .012 - d * .0012) * WXE[this.wx].err * (['spread', 'rspr', 'wing'].includes(o.k) ? WXE[this.wx].wide : 1), .008, .32), brk0 = clamp(P.b + d * .0017 + tempo * .012, .01, .32), far = clamp((62 + d - (100 - this.pos)) / 40, 0, 1), tf = 1 - (1 - far) * .7;
    let brk = brk0 * WXE[this.wx].brk, close = this.pos > 77 ? clamp(P.tr * .85 + d * .0045 + tempo * .008, .04, .42) * (.4 + .6 * WXE[this.wx].brk) : 0; const bh = clamp(P.bh + (this.U[1 - s].middle - 87) * .004 - d * .001, .005, .1), sh = d * .1 + tempo * .5;
    const lid = LID * (this.vs || (this.coach && this.ctl === 'every') ? LID2 : 1); brk *= lid; close *= lid;
    if (this.gp && o.k !== 'off') { brk *= .2; close *= .2; } // tired legs, packed defence
    const p8 = clamp((P.hi + sh - P.x) / (P.hi - P.lo), 0, 1), q = { d, sh, pen, err, brk: brk * (1 - tf), long: brk * tf, close, bh }; q.try = q.long + close; q.run = Math.max(0, 1 - pen - err - brk - close - bh);
    q.x = this.pos + P.x > 96 ? 0 : P.x; q.adv = brk + close + q.run * p8; return q;
  }
  rows(q) { return [['Try', q.try], q.x ? [`${q.x} m+`, q.adv] : ['Held', q.run + q.bh], [q.pen ? 'Knock-on' : 'Drop it', q.err]]; }
  lastOdds(a, mul = 1) {
    const s = this.poss, o = 1 - s, U = this.U, d = this.diff(s, 'spine'), pos = this.pos, near = pos > 72 ? 0 : (72 - pos) * .007, r6 = this.T[s].xiii[6].r, early = this.tk < 6 ? .03 : 0;
    if (a === 'fg') { const D = 100 - pos, w = Math.abs(this.y - 30), k6 = this.T[s].xiii[this.kk()]; return { good: clamp((.88 - D * .0145 + (k6.r - 87) * .006) * (1 - .022 * w * (1 - D / 90)) - WXE[this.wx].fg, .03, .88) }; }
    if (a === '4020') return { good: clamp(.2 + (r6 - 85) * .012 + early - Math.max(0, 28 - pos) * .006, .04, .4) };
    if (a === 'long') return { good: clamp((pos - 18) * .022 + (U[s].spine - 86) * .015, .02, .92) * (1 - WXE[this.wx].high), drop: WXE[this.wx].high };
    if (a === 'run') { const t = clamp((.2 + d * .006 + (U[s].spine - U[o].spine) * .003 - Math.max(0, 80 - pos) * .007) * mul, .01, .5); return { try: t, keep: 0, good: t }; }
    const B = { bomb: [.215 + (U[s].edge - U[o].edge) * .006, .09], grubber: [.175 + WXE[this.wx].skid + (U[s].spine - U[o].spine) * .006, .33], chip: [.035 + d * .002 + Math.max(0, pos - 45) * .0025, .24] }[a];
    const t = clamp((B[0] + (a === 'chip' ? 0 : early)) * mul - (a === 'chip' ? 0 : near), .01, .48), keep = (1 - t) * B[1] * (mul < 1 ? .5 : 1); const drop = a === 'bomb' ? Math.min(.2, WXE[this.wx].high * 1.4) * (1 - t - keep) : 0; return { try: t, keep: keep + drop, drop, good: t + keep + drop };
  }
  krows(k) { const q = this.lastOdds(k); return k === 'fg' ? [['Goes over', q.good], ['Miss', 1 - q.good]] : k === '4020' ? [['Finds touch', q.good], ['Turned over', 1 - q.good]] : k === 'long' ? [['Pinned in 20', q.good], ...(q.drop > .03 ? [['They drop it', q.drop]] : []), ['Run back', 1 - q.good - q.drop]] : [['Try', q.try], ...(k === 'run' ? [] : [['Keep it', q.keep]]), ['Turnover', 1 - q.try - q.keep]]; }
  kopt(k) {
    const n = this.nm(this.poss, this.kk()), L = { fg: [this.pos <= 60 ? '2-point field goal' : 'Field goal', `${n}, ${Math.round(100 - this.pos)} m out, ${Math.abs(this.y - 30) < 4 ? 'dead in front' : `${Math.round(Math.abs(this.y - 30))} m wide`}`], bomb: this.pos > 80 ? ['Cross-field kick', `${n} to the corner`] : ['Bomb', `${n} puts it up`], grubber: ['Grubber', `${n} in behind`], chip: ['Chip and chase', `${n} over the top`], run: ['Run it', 'Back your hands'], long: ['Kick for the corner', `${n} goes long`], 4020: [this.pos <= 20 ? '20/40' : '40/20', `${n} for the sideline`] }[k];
    return { k, t: L[0], who: L[1], rows: this.krows(k), kick: 1 };
  }
  kk() { return this.prev === 6 ? 5 : 6; }
  setOdds() { // play this set out many times to estimate the chance of a try
    let t = 0; const n = 300; for (let i = 0; i < n; i++) { const m = Object.assign(Object.create(Match.prototype), this, { coach: false, sim: true, wait: null, score: [...this.score], hist: this.hist.map(h => [...h]), tries: [{}, {}], gk: [{}, {}], fgs: [[], []], st: this.st.map(x => ({ ...x })) }), s = m.poss, b = m.score[s]; let g = 0; m.gk = [{}, {}]; m.fgs = [[], []]; while (m.poss === s && m.state === 'live' && g++ < (this.clock >= this.lim && !this.gp ? 2 : 40)) { if (m.wait) { const w = m.wait; m.wait = null; w(); } else m.tackle(); } if (m.score[s] >= b + 4) t++; } return t / n;
  }
  // in the wet, sides keep it tighter
  autoPlay() { if (this.kr != null) { const q = R(); return q < .68 ? 'ret' : q < .87 ? 'wing' : 'rspr'; } const k = this.autoPlay1(); return k === 'spread' && R() < (this.wx === 'rain' ? .4 : this.wx === 'wind' ? .2 : 0) ? 'hit' : k; }
  autoPlay1() { if (this.gp) return R() < .82 ? 'hit' : 'scoop'; if (this.pos > 77) { const q = R(), a = this.T[this.poss].tac.att, w = a === 'wide' ? .5 : a === 'spine' ? .36 : .32, m = a === 'middle' ? .22 : .11; return q < w ? 'spread' : q < w + m ? 'hit' : q < .94 ? 'two' : 'scoop'; } const r = R(), W = { middle: [.6, .18, .1], wide: [.32, .22, .38], spine: [.27, .48, .15] }[this.T[this.poss].tac.att]; return r < W[0] ? 'hit' : r < W[0] + W[1] ? 'two' : r < W[0] + W[1] + W[2] ? 'spread' : 'scoop'; }
  atkKick() { return this.pos >= 78 ? (this.kickAlt = !this.kickAlt) ? 'grubber' : 'bomb' : this.pos >= 62 ? 'bomb' : 'chip'; }
  tackle() {
    const s = this.poss; this.tk++; if (this.tk >= 6) return this.last();
    if (this.hum(s) && !this.autoSet) {
      if (this.kr != null) { const c = this.kr, o = ['ret', 'wing', 'rspr'].map(k => { const m = this.mk(k); return { k, m, t: k === 'wing' && c ? 'Pass to the fullback' : PLAYS[k].t, who: m.say, rows: this.rows(this.odds(m)), tag: '' }; }); this.wait = k => this.doPlay(this.autoSet ? this.mk(k) : (o.find(x => x.k === k) || o[0]).m); return { type: 'choice', by: s, play: 1, kr: 1, tk: this.tk, q: 'Zero tackle', sub: `${this.nm(s, c)} has it ${this.where()}`, o }; }
      const o = ['hit', 'two', 'spread', 'scoop'].map(k => { const m = this.mk(k), f = this.fresh(k); return { k, m, t: this.fs && k === 'scoop' ? 'Scoot from the scrum' : PLAYS[k].t, who: m.say, rows: this.rows(this.odds(m)), tag: f <= -1.5 ? 'They are onto it' : f >= 1.5 ? 'Set up nicely' : '' }; });
      if (this.tk >= 3) { o.push(this.kopt(this.atkKick())); if (this.pos <= 40 && this.pos >= 10) o.push(this.kopt('4020')); }
      if (this.pos >= 55 && !this.fs) o.push(this.kopt('fg'));
      this.wait = k => { if (this.autoSet) return this.doPlay(this.mk(k)); const q = o.find(x => x.k === k) || o[0]; return q.kick ? this.exec(q.k) : this.doPlay(q.m); };
      return { type: 'choice', by: s, play: 1, tk: this.tk, q: this.fs ? 'Off the scrum' : ['Zero tackle', '1st tackle', '2nd tackle', '3rd tackle', '4th tackle'][this.count], sub: `${this.clockText()}, ${this.where()}, you ${this.scoreLine()}`, o };
    }
    if (this.gp && this.kr == null && this.tk >= 1 && this.pos >= 60 && this.lastOdds('fg').good > .36) return this.exec('fg'); // golden point: get in range and snap
    if (this.sir && this.half === 2 && this.kr == null && this.pos >= 58 && [0, -1].includes(this.score[s] - this.score[1 - s]) && this.lastOdds('fg').good > .3) return this.exec('fg');
    if (this.tk >= 3 && !this.gp && !this.sir && R() < .035) return this.exec(this.pos <= 40 && this.pos > 14 ? '4020' : this.atkKick());
    return this.doPlay(this.mk(this.autoPlay()));
  }
  // the count on the board: zero when they get it, first after the first tackle, then fifth and last
  get count() { return clamp(this.tk - 1, 0, 5); }
  whereTo() { return this.pos > 50 ? `${Math.round(100 - this.pos)} metres out` : `the ${Math.round(this.pos)}`; }
  where() { return Math.abs(this.pos - 50) < 1 ? 'on halfway' : this.pos > 50 ? `${Math.max(1, Math.round(100 - this.pos))} m out` : `on your own ${Math.round(this.pos)}`; }
  lanes(y, y0) { return lanes(y, y0).filter(i => !this.gone(1 - this.poss, i)); }
  near(y) { const L = this.lanes(y, this.y); return this.fs ? L.filter(i => i < 7) : L; } // forwards are still bound in the scrum
  moves(c, y, n, fb) { const L = this.fs ? this.near(y) : this.lanes(y, this.py), f = i => ({ k: R() < (FWD.includes(c) ? .7 : .28) ? 'fend' : 'step', i }), a = []; for (let j = 0; j < n; j++) a.push(f(L[j])); if (fb) a.push(f(0)); this.st[1 - this.poss].mt += a.length; return a; }
  review(y, k) { const e = y < 9 || y > 51, q = R(); if (e) return this.pos >= 70 && q < .6 ? 'touch' : null; return this.pos >= 84 && ['hit', 'scoop', 'two', 'off'].includes(k) ? q < .36 ? 'held' : q < .46 ? 'knock' : null : null; }
  doPlay(o) {
    const { k, c } = o, s = this.poss, T = this.T[s], st = this.st[s], q = this.odds(o), n = i => i == null ? '' : this.nm(s, i), dn = i => this.nm(1 - s, i), y = o.y, back = o.k === 'off';
    this.ext = false; this.hist[s].push(k); if (back) st.of++; this.px = this.pos; this.py = this.y; if (!back) this.tick(rnd(.36, .5));
    const V = m => ({ n: n(c), d: dn(L[0]), T: T.name, D: this.T[1 - s].name, m }); const L = this.near(y), ev = x => this.play({ pk: { ret: 'hit', wing: 'two', rspr: 'spread' }[k] || k, shape: o.shape, decoy: o.decoy, dh: o.dh, who: c, chain: o.ch, def: L.slice(0, 4), ptb: this.prevOK ? this.lastC : null, ...x });
    const beat = m => m.length ? m[0].k === 'fend' ? say('fend', { n: n(c), d: dn(m[0].i) }) : say('step', { n: n(c), d: dn(m[0].i) }) : `${n(c)} finds a hole`, way = k === 'spread' ? say(o.shape, { n: n(0) }) + ' ' : back ? say('away') + ' ' : '';
    let r = R(); const hit = p => (r -= p) < 0, was = [this.lastC, this.prevOK], done = p => { this.prev = this.lastC = c; this.prevOK = true; return p; };
    if (hit(q.pen)) { const f = this.foul(1 - s, L), p = ev({ type: 'pen', x1: this.pos, y1: this.y, big: 'Penalty', txt: f ? `${f.lead} Penalty to ${T.name}.` : `Penalty to ${T.name}. ${say('pen', V())}` }); this.penalty(this.pos, this.y); if (f) { const w = this.wait; this.wait = () => { this.wait = w; return this.card(f); }; } return p; }
    if (hit(q.err)) {
      if (this.pos >= 82 && (y < 9 || y > 51 || (k !== 'spread' && k !== 'rspr')) && R() < .6) { // over the line, but
        const edge = y < 9 || y > 51, why = edge ? 'touch' : 'knock', Y = why === 'touch' ? (y < 30 ? .5 : 59.5) : y, p = ev({ type: 'denied', ref: why, x1: why === 'touch' ? 100.4 : 101.6, y1: Y, big: 'No try!', txt: why === 'touch' ? `No try! ${pick([`${dn(L[0])} gets to ${n(c)}, and his foot drags the line before the ball is down.`, `${n(c)}'s boot is on the sideline a split second early. Great chase from ${dn(L[0])}.`])} Scrum, ${this.T[1 - s].name} feed.` : `No try! ${pick([`${dn(L[0])} jolts it loose as ${n(c)} reaches out.`, `It comes free from ${n(c)} in the tackle, right on the line.`])} Scrum, ${this.T[1 - s].name} feed.` }); st.err++; this.turnover(96, clamp(Y, 4, 56)); this.state = 'scrum'; return p;
      }
      const smash = R() < .4 && k !== 'spread', to = clamp(this.pos + (smash ? rnd(0, 3) : rnd(1, 6)), 1, 99), h = smash ? this.hitman(L) : null; st.err++; if (smash) this.st[1 - s].bh++;
      const p = ev({ type: 'error', x1: to, y1: y, hit: h, big: smash ? 'Big hit!' : '', txt: smash ? say('smashball', { ...V(), d: dn(h) }) : back ? say('erroff', V()) : say(this.wx === 'rain' && R() < .6 ? 'wet' : 'err', V()) }); this.turnover(to, y); this.state = 'scrum'; if (this.clock < this.lim) p.txt += ' Scrum.'; return p;
    }
    this.st[1 - s].tk += R() < .6 ? 3 : 2;
    if (hit(q.long)) { const m = this.moves(c, y, 1, R() < .65); this.y = clamp(y + rnd(-7, 7), 4, 56); st.lb++; st.m += 100 - this.pos; const p = ev({ type: 'try', long: 1, moves: m, x1: 103, y1: this.y, big: 'Try!', txt: way + say('long', { ...V(), b: beat(m) }) }); this.addTry(c); return p; }
    if (hit(q.brk)) { const m = this.moves(c, y, 1), g = Math.max(Math.min(rnd(22, 62) + q.d, 97 - this.pos), Math.min(16, 97 - this.pos)); this.y = clamp(y + rnd(-7, 7), 4, 56); st.lb++; st.m += g; this.pos += g; const f = this.pos > 60 && !this.sir ? this.foul(1 - s, L, 1) : null; if (f) this.wait = () => { this.penalty(this.pos, this.y); return this.card(f); }; return done(ev({ type: 'break', moves: m, x1: this.pos, y1: this.y, txt: way + say('brk', { ...V(Math.floor(g)), b: beat(m) }) })); }
    if (hit(q.close)) { const ref = this.review(y, k), m = !ref && R() < .65 ? this.moves(c, y, 1) : [], Y = ref === 'touch' ? (y < 30 ? 2.6 : 57.4) : y; this.y = Y; const p = ev({ type: 'try', ref, moves: m, x1: ref ? 101.6 : 102, y1: Y, big: 'Try!', txt: ref ? this.given(ref) + pick({ touch: [`${n(c)} plants it with ${dn(L[0])} hanging off him.`, `${n(c)} goes airborne, ${dn(L[0])} hits him, and he still gets it down inside the corner post.`, `What a finish from ${n(c)}, his boot millimetres off the line.`], held: [`${n(c)} drags ${dn(L[0])} over the line with him.`, `${n(c)} burrows under ${dn(L[0])} and finds the grass.`], knock: [`${n(c)} stretches out of ${dn(L[0])}'s tackle and hangs on to it.`] }[ref]) : way + (m.length && R() < .45 ? `${beat(m)} and scores!` : say({ hit: 'tryhit', two: 'tryshort', spread: 'trywide', scoop: 'tryscoop', off: 'tryoff', ret: 'tryhit', wing: 'trywide', rspr: 'trywide' }[k], V())) }); this.addTry(c); return p; }
    if (hit(q.bh)) { const h = this.hitman(L), g = clamp(rnd(-2, 2.5), 1 - this.pos, 97 - this.pos); this.st[1 - s].bh++; this.pos += g; this.y = y; st.m += Math.max(0, g); const p = done(ev({ type: 'run', hit: h, x1: this.pos, y1: y, big: 'Big hit!', txt: say('smash', { ...V(), d: dn(h) }) })); this.maybeHurt(s, c, h, 1); return p; }
    const P = PLAYS[k]; let g = Math.max(.5, rnd(P.lo, P.hi) + q.sh); if (this.pos + g > 97) g = Math.max(.3, 97 - this.pos - rnd(0, 2)); const m = g > 9 && R() < .5 ? this.moves(c, y, 1) : []; this.pos = Math.min(98, this.pos + g); this.y = y; st.m += g; const mm = Math.max(1, Math.floor(g));
    if (this.pos > 90 && k !== 'spread' && R() < .05) { // over, but they get under it: play-the-ball ten out, and the count goes on
      const p = ev({ type: 'denied', ref: 'held', moves: [], x1: 101.3, y1: clamp(y, 4, 56), big: 'Held up!', txt: `Held up! ${pick([`They got a hand under it. ${n(c)} can't find the grass.`, `${n(c)} is over the line, but ${dn(L[0])} has his arm under the ball.`])} Play the ball 10 out.` }); this.pos = 90; this.y = clamp(y, 9, 51); this.starts(c, true); return p;
    }
    const held = !back && k !== 'spread' && k !== 'rspr' && R() < (FWD.includes(c) ? .12 : .06), p = ev({ type: 'run', moves: m, held, x1: this.pos, y1: y, txt: held ? say('held', V(mm)) : this.pos > 90 ? way + say('line', V(mm)) : way + (m.length ? `${beat(m)}. ${mm} metres.` : say(g >= P.x ? 'good' : 'poor', V(mm))) }); done(); if (!held) this.maybeHurt(s, c, L[0]);
    if (held) { const m = this.mk('off'); p.sup = m.c; p.supy = m.y; this.offer(c, m); } return p;
  }
  given(ref) { return { touch: 'He stayed in! Video ref says try. ', held: 'He got it down! Video ref says try. ', knock: 'Good control, says the video ref. ', }[ref]; }
  hitman(L) { const a = L.slice(0, 5).filter(i => FWD.includes(i)), r = i => this.T[1 - this.poss].xiii[i].r; return a.sort((x, y) => r(y) - r(x))[0] ?? L[0]; }
  offer(c, m) {
    const s = this.poss, human = this.hum(s) && !this.autoSet;
    this.wait = () => {
      if (!human) return R() < (this.gp ? 0 : .4) ? this.doPlay(m) : this.sim ? this.tackle() : this.step();
      return Object.assign(this.ask('Offload on?', `${this.where()}, you ${this.scoreLine()}`, [{ k: 'yes', t: 'Offload it', who: `Pop it to ${this.nm(s, m.c)}`, rows: this.rows(this.odds(m)) }, { k: 'no', t: 'Hang on to it', who: 'Take the tackle', rows: [['Keep the ball', 1]] }], a => a === 'yes' ? this.doPlay(m) : this.step()), { live: 1 });
    };
  }
  clockText() { return mmss(this.gp ? this.clock : Math.min(this.clock, this.lim)); }
  scoreLine() { const m = this.score[0] - this.score[1]; return m > 0 ? `lead by ${m}` : m < 0 ? `trail by ${-m}` : 'are level'; }
  last() {
    this.complete(this.poss); const s = this.poss, m = this.score[s] - this.score[1 - s], late = this.clock > 72 || this.gp, pos = this.pos; this.st[s].done++; this.px = this.pos; this.py = this.y;
    const D = 100 - pos, od = this.lastOdds('fg').good, end = this.clock > 70, fg = this.wantFG(m, od, D), on = this.coach && this.ctl !== 'off';
    if (this.hum(s) && !this.autoSet) {
      const ks = [...(pos >= 55 ? ['fg'] : []), ...(pos <= 40 ? ['long', ...(pos >= 10 ? ['4020'] : []), 'chip', 'run'] : pos < 60 ? ['long', 'chip', 'bomb', 'run'] : ['bomb', 'grubber', 'run'])];
      return this.ask('5th and last', `${this.clockText()}, ${this.where()}, you ${this.scoreLine()}`, ks.map(k => this.kopt(k)), a => this.vs && pos > 60 ? this.guess(a) : this.exec(a), '', 1);
    }
    if (on && !this.vs && s === 1 && pos > 66 && (late || (this.asks1 = (this.asks1 || 0) + 1, this.asks1 < 12 && R() < .5))) {
      return this.guess(this.auto(fg));
    }
    return this.exec(this.auto(fg));
  }
  // the defending coach picks what is coming. Right: they are all over it. Wrong: the door is a bit wider.
  guess(real) {
    const pos = this.pos, d = 1 - this.poss, ks = ['bomb', 'grubber', 'run'], save = g => [1 - this.lastOdds(g, .35).try, 1 - avg(ks.filter(x => x !== g).map(x => this.lastOdds(x, 1.2).try))];
    return this.ask('Their last tackle. What is coming?', `${this.clockText()}, ${Math.round(100 - pos)} m from your line, you ${this.scoreLine()}`, [['bomb', 'Bomb', 'Back three drop deep'], ['grubber', 'Grubber', 'Cover the in-goal'], ['run', 'They run it', 'Everyone up']].map(([k, t, who]) => { const v = save(k); return { k, t, who, rows: [['Stop it if right', v[0]], ['If wrong', v[1]]] }; }), a => ks.includes(real) ? this.exec(real, a === real ? .35 : 1.2, a === real) : this.exec(real), '', 1, d);
  }
  // when a team would really take the one: level or protecting a lead late, or just before half-time. Almost never when behind.
  wantFG(m, od, D) {
    if (this.pos < 55) return false; if (this.gp) return od > .12; const end = this.clock > 64; if (od < .34 || D > 40) return false;
    return (m === 0 && end) || ([6, 12].includes(m) && end && R() < .85) || (m === 18 && end && R() < .2) || ([1, 2, 3, 4, 5, 7, 8].includes(m) && this.clock > 73 && R() < .3) || (m === -1 && this.clock > 78 && R() < .4) || (m >= 0 && m < 19 && this.half === 1 && this.clock > 37.8 && R() < .5);
  }
  auto(fg) { const k = this.T[this.poss].tac.kick; if (fg) return 'fg'; if (this.gp) return 'long'; if (this.sir && this.pos < 58) return R() < .75 ? 'run' : 'chip'; if (this.pos < 58) return this.pos <= 40 && this.pos > 15 && R() < .07 ? '4020' : 'long'; if (R() < .4) return this.wx === 'rain' ? 'grubber' : this.wx === 'wind' ? 'bomb' : R() < .6 ? k : pick(['bomb', 'grubber', 'run']); return R() < .6 ? k : pick(['bomb', 'grubber', 'run']); }
  exec(a, mul = 1, read) {
    const s = this.poss, o = 1 - s, ki = this.kk(), kk = this.nm(s, ki), pre = read ? 'You read it! ' : '', q = this.lastOdds(a, mul), pos = this.pos, dh = this.fs ? 6 : this.prev === 8 ? 12 : 8; this.px = pos; this.py = this.y; this.ext = false; this.tick(.55); const r = R(), far = this.st[s];
    const ev = x => this.play({ type: 'kick', kind: a, who: ki, dh, ptb: this.prevOK ? this.lastC : null, ...x }), keep = c => { this.prev = this.lastC = c; this.prevOK = true; };
    const under = y => R() < .55 ? (y < 18 ? 1 : y > 42 ? 4 : 0) : 0; // who gets under it: a winger near his own touchline, otherwise the fullback
    const spill = (at, y, c, extra) => { const p = ev({ x1: at, y1: y, catch: 1, fc: c, drop: 1, big: 'Dropped it!', txt: `${this.nm(o, c)} ${this.wx === 'wind' ? pick(['misjudges it in the wind and spills it', 'loses it as the breeze takes the ball']) : this.wx === 'rain' ? pick(['can’t hold it, it’s like soap', 'drops it cold in the rain']) : 'puts it down under pressure'}! Scrum, ${this.T[s].name} feed.`, ...extra }); this.st[o].err++; this.newSet(s, at, y); this.state = 'scrum'; return p; };
    if (a === 'run') {
      const m = this.mk('spread'), y = m.y, L = this.lanes(y, this.y), base = { type: 'run', pk: 'spread', shape: m.shape, decoy: m.decoy, chain: m.ch, who: m.c, def: L.slice(0, 4), kind: null };
      if (r < q.try) { this.y = y; const p = ev({ ...base, type: 'try', moves: this.moves(m.c, y, 1), x1: 102, y1: y, big: 'Try!', txt: `They ran it on the last! ${this.nm(s, m.c)} scores!` }); this.addTry(m.c); return p; }
      const to = Math.min(pos + rnd(2, 9), 97), p = ev({ ...base, x1: to, y1: y, txt: pre + `${this.nm(s, m.c)} is wrapped up on the last. Changeover.` }); this.handover(to, y); return p;
    }
    if (a === 'fg') { const ok = r < q.good, two = pos <= 60, p = ev({ type: 'fg', kind: null, x0: pos, ok, big: ok ? (two ? 'Two-pointer!' : 'Field goal!') : '', txt: ok ? (two ? `${kk} from ${Math.round(100 - pos)} metres! That's worth two!` : `${kk} drops back in the pocket and nails it!`) : `${kk} snaps at the field goal. Wide!` }); if (ok) { this.fgs[s].push([this.T[s].xiii[ki].n, two ? 2 : 1]); this.score[s] += two ? 2 : 1; this.state = 'kickoff'; } else { this.turnover(80, 30); this.state = 'tap20'; } return p; }
    if (a === '4020') {
      const short = pos <= 20, y = this.y < 30 ? 61 : -1; if (r < q.good) { this.pos = short ? rnd(61, 68) : rnd(80, 86); this.y = y < 30 ? 18 : 42; this.pos = Math.min(this.pos, 90); far.km += 40; this.tk = 0; this.prevOK = false; this.prev = null; const p = ev({ kind: 'touch', x1: this.pos + 1, y1: y, big: short ? '20/40!' : '40/20!', txt: `${kk} finds the sideline! Your tap, 20 in from touch.`.replace('Your', s ? 'Their' : 'Your') }); this.tap = true; return p; }
      if (R() < .35) { const p = ev({ kind: 'touch', x1: Math.min(pos + 40, 84), y1: y, txt: `${kk} puts it out on the full. Handover back where he kicked it.` }); this.handover(pos, clamp(this.y, 9, 51)); return p; }
      const to = clamp(pos + 38, 45, 88), p = ev({ kind: 'long', x1: to, y1: y < 30 ? 14 : 46, catch: 1, up: 1, txt: `${kk} goes for the sideline and it stays in.` }); far.km += 34; this.turnover(to, y < 30 ? 14 : 46); this.fielded(0); return p;
    }
    if (a === 'long') {
      if (R() < q.drop) { const y = rnd(8, 52), at = rnd(Math.min(pos + 32, 74), Math.min(pos + 50, 90)); far.km += at - pos; return spill(at, y, under(y)); }
      if (r < q.good / (1 - q.drop) * .2) { const e = rnd(81, 91), ty = R() < .5 ? 61 : -1, p = ev({ kind: 'touch', x1: e, y1: ty, txt: `${kk} bounces it into touch ${Math.round(100 - e)} out. Scrum, ${this.T[o].name} feed.` }); far.km += e - pos; this.turnover(e, ty < 30 ? 18 : 42); this.state = 'scrum'; return p; }
      const ok = r < q.good / (1 - q.drop), end = ok ? rnd(81, 93) : rnd(Math.min(pos + 28, 66), Math.min(pos + 46, 78)), y = rnd(8, 52), c = under(y), at = Math.min(end + (ok ? 1 : 5), 95), p = ev({ x1: at, y1: y, catch: 1, up: 1, fc: c, txt: ok ? say('longk', { k: kk }) : say('badk', { k: kk }) }); far.km += end - pos; this.turnover(at, y); this.fielded(c); return p;
    }
    const y = a === 'bomb' ? pick([rnd(6, 16), rnd(44, 54)]) : a === 'chip' ? clamp(this.y + rnd(-10, 10), 6, 54) : rnd(14, 46), cp = a === 'bomb' ? (y < 30 ? [1, 1, 2] : [4, 4, 3]) : [0, 11 - ki, 1, 4, 2, 3].filter(i => i !== this.prev), c = pick(cp.filter(i => !this.marked(i)).length ? cp.filter(i => this.got(i) < 3) .concat(cp.filter(i => this.got(i) < 2)) : cp) ?? cp[0], n = this.nm(s, c);
    if (r < q.try) { this.y = y; const p = ev({ to: c, x1: 102, y1: y, land: a === 'chip' ? Math.min(pos + 16, 98) : a === 'bomb' ? 97 : 101, try: 1, big: 'Try!', txt: (a === 'bomb' ? say('bombtry', { n, k: kk, D: this.T[o].name }) : a === 'chip' ? `Chip, chase, and ${n} gathers it on the fly! Try!` : say('grubtry', { n, k: kk })) }); this.addTry(c); return p; }
    if (r < q.try + q.keep) {
      if (a === 'bomb' && r >= q.try + q.keep - q.drop) return spill(Math.min(Math.max(pos + 10, 88), 90), y, under(y));
      if (a === 'grubber') { const p = ev({ x1: 103, y1: y, catch: 1, txt: `${this.nm(o, 0)} is trapped in-goal. Goal-line drop-out!`, trap: 1 }); this.state = 'dropout'; this.prevOK = false; this.prev = null; return p; }
      const to = Math.min(pos + (a === 'chip' ? rnd(14, 26) : 18), 96); const p = ev({ to: c, keep: 1, x1: to, y1: y, land: Math.max(pos + 8, to - 5), txt: a === 'chip' ? `${n} regathers the chip!` : `${n} wins it back in the air. Tackle count keeps running.` }); this.pos = to; this.y = y; keep(c); if (this.tk >= 6) this.tk = 0; if (!this.tk) p.txt = p.txt.replace(' Tackle count keeps running.', ' Fresh set.'); return p;
    }
    if (a !== 'chip' && pos > 80 && R() < .3) { const p = ev({ x1: 103, y1: y, catch: 1, txt: a === 'bomb' ? `${this.nm(o, 0)} takes it on the full in-goal. Tap on the 20.` : `${kk} puts too much on it and it runs dead. Tap on the 20.`, dead: a !== 'bomb' }); this.turnover(80, 30); this.state = 'tap20'; return p; }
    const to = a === 'chip' ? Math.min(pos + 14, 92) : a === 'bomb' ? Math.max(pos + 12, 92) : 95, fc = under(y), p = ev({ x1: Math.min(to, 95), y1: y, catch: 1, up: 1, fc, txt: pre + say(a === 'grubber' ? 'tidy' : 'safe', { n: this.nm(o, fc) }) }); this.turnover(Math.min(to, 95), y); this.fielded(fc); return p;
  }
  run() { let n = 0; while (!this.over && n++ < 1500) { const p = this.step(); if (p && p.type === 'choice') this.step(p.o[0].k); } return this; }
}
