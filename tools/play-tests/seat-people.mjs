// HOT SEAT: players that are numbers. They have keys only (on or off), see everything `late` seconds after it is so, hold a key at least 0.06 s, and do not know what the rules know: how much the sheet springs back they learn from
// the bends they have made, and an order is tried until something hits. They say whether a job can be done by a hand and how hard it is; nothing about how it feels.
//   node tools/play-tests/seat-people.mjs [runs]
import * as C from '../../play/20270204/seat-core.js';

export const PEOPLE = Object.freeze({
  //            reaction, when a hand moves (mm), sees corners ahead (s), holds the pace, sharpness of the release (s), thinks before a line (s), knows the order (share)
  good: { late: 0.20, feels: 2.2, ahead: 0.30, low: 0.86, high: 1.16, release: 0.022, think: 0.45, knows: 1, learns: 0.9 },
  middling: { late: 0.22, feels: 3.0, ahead: 0.16, low: 0.82, high: 1.14, release: 0.035, think: 0.8, knows: 0.75, learns: 0.7 },
  first: { late: 0.26, feels: 3.8, ahead: 0, low: 0.75, high: 1.12, release: 0.055, think: 1.3, knows: 0.4, learns: 0.4 },
});
export function person(kind, seed = 1) {
  const p = typeof kind === 'string' ? PEOPLE[kind] : kind; let n = seed * 7919, spring = 0.02, wait = 0, want = 0, tried = new Set(), level = -1, seen = [], go = false, steer = 0, hold = 0, aim = null, dead = 0, hand = 0; const moved = [];
  const rnd = () => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; let x = Math.imul(n ^ (n >>> 12), 0x297a2d39); x ^= x >>> 15; return (x >>> 0) / 4294967296; }, bell = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73;
  return (s) => {
    if (s.level !== level) { level = s.level; tried = new Set(); aim = null; } for (const e of s.events) if (e.type === 'made' || e.type === 'short') spring += (e.came / e.held - spring) * p.learns;
    if (s.stage === 'cut' || s.stage === 'weld') {
      const { run } = s, k = s.stage === 'cut' ? 1 : 0.4; seen.push([run.s, run.d, run.v / run.pace]); while (seen.length > p.late / C.STEP) seen.shift(); if (!run.on || run.lost) { seen = []; moved.length = 0; hand = 0; steer = 0; return { go: true }; }
      moved.push(hand * C.STEP); hand += ((steer ? Math.sign(steer) * 30 * k : 0) - hand) * C.STEP / 0.08; while (moved.length > p.late / C.STEP) moved.shift(); if ((hold -= C.STEP) > 0) return { go, steer }; const [, was, v] = seen[0], own = p.own ?? 0.8, d = was + own * moved.reduce((a, b) => a + b, 0); // (one knows what one's own hand has just done, though the eye is late)
      go = v < p.low ? true : v > p.high ? false : go; let bend = 0; if (p.ahead && s.stage === 'cut') { const way = C.wayOf(s.part), a = C.placeOn(way, run.s), b = C.placeOn(way, Math.min(way.total, run.s + run.v * p.ahead)); bend = b.heading - a.heading; if (Math.abs(bend) > 0.7 && v > 0.95) go = false; }
      const to = -d / (p.feels * k) - (Math.abs(bend) > 0.5 ? Math.sign(bend) * 0.9 : 0); steer = Math.abs(to) > 1 ? Math.sign(to) : 0; hold = steer ? Math.max(0.06, Math.min(0.24, Math.abs(d) / (34 * k) + 0.02 * bell())) + 0 : 0.05; return { go, steer };
    }
    if (s.stage !== 'bend') return {}; const { press } = s;
    if (press.phase === 'open') {
      if (dead < p.think) { dead += C.STEP; return {}; } const line = C.lineOf(s), free = C.left(s);
      if (!aim || s.made[aim] !== undefined) { const right = s.part.order.find((one) => s.made[one] === undefined), other = free[Math.floor(rnd() * free.length)].kind; aim = rnd() < p.knows ? right : other; }
      if (line.kind !== aim) { if (s.slide > 0) return {}; if ((wait -= C.STEP) > 0) return {}; wait = 0.16; return { turn: 1 }; }
      if (s.face !== line.way && s.slide <= 0) return { flip: true }; if (s.slide > 0) return {};
      want = line.bends[0].degrees / (1 - spring) + s.close * p.release * bell(); return { press: true };
    }
    dead = 0; if (press.phase === 'bang') { const line = s.part.lines.find((one) => one.kind === aim); void line; aim = s.part.order.find((one) => s.made[one] === undefined || one === press.blame?.kind); }
    return { press: press.phase === 'down' && press.load < want };
  };
}
export function play(kind, seed, options = {}) { const s = C.create({ seed, options }), hand = typeof kind === 'function' ? kind : person(kind, seed), seen = {}; while (!s.over && s.time < 900) { C.step(s, hand(s)); for (const e of s.events) seen[e.type] = (seen[e.type] || 0) + 1; } return { ...C.result(s), seen }; }
if (process.argv[1]?.endsWith('seat-people.mjs')) {
  const runs = +process.argv[2] || 24;
  for (const kind of [...Object.keys(PEOPLE), 'all keys held', 'nothing but Space']) {
    const hand = { 'all keys held': (s_) => ({ go: true, steer: 0, press: true, turn: s_.time < 0.01 ? 1 : 0, flip: false }), 'nothing but Space': () => { let t = 0; return (s) => { t += C.STEP; return { go: t % 1.2 < 0.6, press: t % 2 < 1.6 }; }; } }[kind], all = Array.from({ length: runs }, (_, i) => play(hand ? (kind === 'nothing but Space' ? hand() : hand) : kind, i + 1)), mean = (f) => (all.reduce((sum, r) => sum + f(r), 0) / runs).toFixed(1);
    console.log(kind.padEnd(18), 'done', all.filter((r) => r.ok).length, 'of', runs, '| parts', mean((r) => r.parts), '| score', mean((r) => r.score), '| left', mean((r) => r.clock), 's | took', mean((r) => r.seconds), '| off', mean((r) => r.seen.off || 0), 'bridges', mean((r) => r.seen.bridge || 0), 'short', mean((r) => r.seen.short || 0), 'over', mean((r) => r.seen.over || 0), 'clash', mean((r) => r.seen.clash || 0), 'wrong', mean((r) => r.seen.wrong || 0), '| cut', mean((r) => 100 * r.log.reduce((a, l) => a + l.cut, 0) / Math.max(1, r.log.length)));
  }
}
