// The sound of a plucked electric guitar, worked out sample by sample: strings, pickups, tone circuit, a clean amplifier, a small room.
// Nothing here is recorded. One file on purpose: the audio thread loads it as its worklet, the fallback and the tests import the same code.
//
// A STRING is a pair of travelling waves shut between the saddles and the fret: one delay line as long as one swing, closed through
//   a loss filter   (how fast the note and its high tones die; its two numbers are worked out from the dying times wanted),
//   an allpass chain (stiffness: the high tones run a little sharp, more on thick plain wire),
//   a 6 point Lagrange read (the part of a sample that is left, so that every fret is in tune).
// The delay of every one of these is taken off the line's length at the note's own frequency. Two such loops stand for the two ways a
// string can swing, up and down (the pickups hear it) and sideways (they hear a quarter of it; it dies more slowly, one cent higher).
// A PLUCK puts in one swing of the wave of a string let go at a point: a block as wide as that point's distance from the saddles, its edges
// rounded by the pick. Its partial n is sin(n pi p) / n, and a pickup at d hears sin(n pi d) of it: the comb of the pluck and the comb of the pickup.
// HAMMER-ON: the finger drives the string down at the wire (a saw, 1 / n). PULL-OFF: a small pluck where the finger was. SLIDE: a hammer-on without
// the blow at every wire. The string goes on swinging through all of them; only its length changes, over a few thousandths of a second.
//
// Constants marked `chosen` were set for play and by calculation, not measured on the guitars of this site.

export const OPEN_HZ = Object.freeze([40, 45, 50, 55, 59, 64].map((midi) => 440 * 2 ** ((midi - 69) / 12))); // standard tuning, A = 440 Hz
export const share = (fret) => 2 ** (-fret / 12);

// Dying times in seconds to a thousandth (-60 dB) for the open string: its lowest tone, and a tone at 3 kHz. Chosen, within what is usual for
// a solid guitar: wound strings lose their high tones sooner. `stiff` is B of f_n = n f sqrt(1 + B n^2), from the textbook formula
// B = pi^3 E d^4 / (64 T L^2) for a common light set of steel strings (the core counts for the wound ones). `level` evens out how loud they come.
export const STRING = Object.freeze([
  { low: 13, high: 1.15, stiff: 1.3e-4, wound: 1, chain: 6, level: 0.92 },
  { low: 12, high: 1.3, stiff: 5.6e-5, wound: 0.8, chain: 4, level: 0.98 },
  { low: 11, high: 1.5, stiff: 3.4e-5, wound: 0.6, chain: 4, level: 1.02 },
  { low: 9, high: 2.1, stiff: 1.07e-4, wound: 0, chain: 2, level: 1 },
  { low: 8, high: 2.3, stiff: 4e-5, wound: 0, chain: 2, level: 0.98 },
  { low: 7, high: 2.5, stiff: 1.3e-5, wound: 0, chain: 2, level: 0.95 },
].map(Object.freeze));
export const FINGER_LOSS = 1.35; // a finger holds less firmly than the nut (chosen)
export const HIGH_AT = 3000;
export const DAMP = Object.freeze({ touch: 0.12, release: 0.3, mute: 0.07 }); // dying times under a hand laid on, a finger lifted, a palm (chosen)
export const SIDE = Object.freeze({ cents: 1, dies: 1.6, heard: 0.25 }); // the sideways swing (chosen)

// ---- working out one note ----
const TAU = 2 * Math.PI, lowDelay = (a, w) => Math.atan2(a * Math.sin(w), 1 - a * Math.cos(w)) / w, passDelay = (c, w) => 1 - 2 * Math.atan2(c * Math.sin(w), 1 + c * Math.cos(w)) / w;
// The dying time of a tone at `hz` on a string at a fret; `hand` is the time to a thousandth that a hand on the string imposes (0: none).
export function dying(string, fret, hz, hand = 0) {
  const s = STRING[string], k = 3 * Math.LN10, slow = k / s.low, fast = (k / s.high - slow) / (HIGH_AT ** 2 - OPEN_HZ[string] ** 2);
  const rate = slow * share(fret) ** -0.7 * (fret > 0 ? FINGER_LOSS : 1) + fast * Math.max(0, hz * hz - OPEN_HZ[string] ** 2) + (hand ? k / hand * (1 + hz / 2500) : 0);
  return k / rate;
}
// Everything a loop needs to give `hz` at a fret: a, b of the loss filter y = b x + a y', c of each allpass, the two delays read (samples).
export function design(rate, string, fret, cents = 0, hand = 0, out = {}) {
  const s = STRING[string], hz = OPEN_HZ[string] * 2 ** (fret / 12 + cents / 1200), w = TAU * hz / rate, turn = rate / hz, k = 3 * Math.LN10;
  const over = Math.min(Math.max(HIGH_AT, 4 * hz), 0.4 * rate), w2 = TAU * over / rate;
  const g1 = Math.exp(-k / dying(string, fret, hz, hand) / hz), g2 = Math.exp(-k / dying(string, fret, over, hand) / hz), r = (g2 / g1) ** 2;
  const c1 = Math.cos(w), c2 = Math.cos(w2), q = (c1 - r * c2) / (1 - r), a = q > 1 ? q - Math.sqrt(q * q - 1) : 0;
  const flat = Math.sqrt(1 + a * a - 2 * a * c1);
  out.a = a; out.b = Math.min(g1 * flat, 0.999995 * (1 - a)); // (never a gain of one or more at rest)
  out.bSide = Math.min(Math.exp(-k / (dying(string, fret, hz, hand) * SIDE.dies) / hz) * flat, 0.999995 * (1 - a));
  // stiffness: the partial near 2.5 kHz comes out where f_n = n f sqrt(1 + B n^2) has it; B grows as the string gets shorter
  const B = s.stiff * share(fret) ** -2, n = Math.max(4, Math.round(2500 / hz)), wn = Math.min(2.8, n * w * Math.sqrt((1 + B * n * n) / (1 + B)));
  const need = turn * (1 - Math.sqrt((1 + B) / (1 + B * n * n))) - (lowDelay(a, w) - lowDelay(a, wn));
  let lo = -0.95, hi = 0;
  if (need <= 0) lo = 0; else for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (s.chain * (passDelay(mid, w) - passDelay(mid, wn)) > need) lo = mid; else hi = mid; }
  out.c = (lo + hi) / 2;
  const taken = lowDelay(a, w) + s.chain * passDelay(out.c, w);
  out.turn = turn; out.delay = turn - taken; out.delaySide = turn * 2 ** (-SIDE.cents / 1200) - taken;
  return out;
}

// ---- the pick ----
const edge = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * t)); // a corner rounded over one unit
export const pickEdge = (strength) => 0.00055 - 0.00037 * Math.min(1, Math.max(0, strength)); // seconds: a hard pluck lets go faster and is brighter (chosen)

// One loop pair: the string's two ways of swinging, the line the pickups read, and the pluck that is going into them.
class Loop {
  constructor(size, chain) {
    this.size = size; this.mask = size - 1; this.chain = chain;
    this.up = new Float64Array(size); this.side = new Float64Array(size); this.heard = new Float64Array(size);
    this.passUp = new Float64Array(chain); this.passSide = new Float64Array(chain);
    this.now = {}; this.next = {}; this.tapUp = new Float64Array(6); this.tapSide = new Float64Array(6);
    this.clear();
  }
  clear() {
    this.up.fill(0); this.side.fill(0); this.heard.fill(0); this.passUp.fill(0); this.passSide.fill(0);
    this.w = 0; this.lowUp = 0; this.lowSide = 0; this.awake = false; this.still = 0; this.fade = 1; this.fadeBy = 0; this.pickSound = 0;
    this.kind = 0; this.t = 0; this.mix = 1; this.mixBy = 0; this.ramp = 0; this.oldUp = 0; this.oldSide = 0; this.peak = 0;
    this.a = 0; this.b = 0; this.bSide = 0; this.c = 0; this.delay = 8; this.delaySide = 8; this.fixed = false;
  }
  settle(d) { this.a = d.a; this.b = d.b; this.bSide = d.bSide; this.c = d.c; this.delay = d.delay; this.delaySide = d.delaySide; this.ramp = 0; this.mix = 1; this.fixed = false; }
  // to another length over n samples: `jump` reads the old place and the new one side by side (a new fret), otherwise the place itself moves (a bend)
  toward(d, n, jump) {
    if (jump) { this.oldUp = this.delay; this.oldSide = this.delaySide; this.delay = d.delay; this.delaySide = d.delaySide; this.dDelay = 0; this.dSide = 0; this.mix = 0; this.mixBy = 1 / n; } else { this.dDelay = (d.delay - this.delay) / n; this.dSide = (d.delaySide - this.delaySide) / n; }
    this.da = (d.a - this.a) / n; this.db = (d.b - this.b) / n; this.dbSide = (d.bSide - this.bSide) / n; this.dc = (d.c - this.c) / n;
    this.aim = d; this.ramp = n; this.fixed = false;
  }
}
function taps(into, f) { // the six weights of a read that lies f of a sample past the third
  const a = f + 2, b = f + 1, d = f - 1, e = f - 2, g = f - 3;
  into[0] = b * f * d * e * g / -120; into[1] = a * f * d * e * g / 24; into[2] = a * b * d * e * g / -12; into[3] = a * b * f * e * g / 12; into[4] = a * b * f * d * g / -24; into[5] = a * b * f * d * e / 120;
}
const loose = new Float64Array(6);
function read6(line, mask, w, delay) { // `delay` samples before w, between samples
  const whole = Math.floor(delay); taps(loose, delay - whole); const i = w - whole + 2;
  return loose[0] * line[i & mask] + loose[1] * line[(i - 1) & mask] + loose[2] * line[(i - 2) & mask] + loose[3] * line[(i - 3) & mask] + loose[4] * line[(i - 4) & mask] + loose[5] * line[(i - 5) & mask];
}
export const biquad = () => ({ b0: 1, b1: 0, b2: 0, a1: 0, a2: 0, x: 0, y: 0 });
export function shape(q, kind, rate, hz, Q, dB = 0) { // the usual second-order filters
  const w = TAU * hz / rate, c = Math.cos(w), s = Math.sin(w) / (2 * Q), A = 10 ** (dB / 40); let b0, b1, b2, a0, a1, a2;
  if (kind === 'low') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + s; a1 = -2 * c; a2 = 1 - s; } else if (kind === 'high') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + s; a1 = -2 * c; a2 = 1 - s; } else if (kind === 'band') { b0 = s; b1 = 0; b2 = -s; a0 = 1 + s; a1 = -2 * c; a2 = 1 - s; } else { b0 = 1 + s * A; b1 = -2 * c; b2 = 1 - s * A; a0 = 1 + s / A; a1 = -2 * c; a2 = 1 - s / A; }
  q.b0 = b0 / a0; q.b1 = b1 / a0; q.b2 = b2 / a0; q.a1 = a1 / a0; q.a2 = a2 / a0; return q;
}
export const pass = (q, x) => { const y = q.b0 * x + q.x; q.x = q.b1 * x - q.a1 * y + q.y; q.y = q.b2 * x - q.a2 * y; return y; };

// Two instruments: the solid walnut body and the printed one differ here only in where their pickups stand (given by the map) and in how much
// of the wood or plastic is heard beside the amplifier (chosen: the light printed shell a little more, and higher).
export const BODY = Object.freeze({ solid: { gain: 0.05, tones: [[112, 6, 1], [214, 8, 0.7], [418, 9, 0.5]] }, printed: { gain: 0.085, tones: [[148, 5, 1], [286, 7, 0.9], [612, 8, 0.7]] } });
export const WIRING = Object.freeze({ henry: 3.2, ohm: 7000, cable: 5.2e-10, pot: 250000, amp: 1e6, cap: 22e-9 }); // a usual single coil, pots, cap and cable (textbook values)
const EVEN = Object.freeze({ bridge: [0.068, 0.063, 0.058, 0.053, 0.048, 0.043], neck: [0.235, 0.235, 0.235, 0.235, 0.235, 0.235] });
const SEGMENT = 64, CROSS = 0.0045, BEND_TIME = 0.012, GONE = 0.007, STRUM = 0.15, STILL = 1e-6; // seconds: a new fret, a bend, a string stopped by the pick, the longest strum; the loudness that counts as none

export class GuitarVoice {
  constructor(rate, { pickups = EVEN, body = 'solid', seed = 7 } = {}) {
    this.rate = rate; this.frame = 0; this.pickups = pickups; this.noise = seed >>> 0 || 1; this.queue = [];
    const size = 2 ** Math.ceil(Math.log2(rate / OPEN_HZ[0] * 1.02 + 16));
    this.strings = STRING.map((s, k) => {
      const turn = rate / OPEN_HZ[k], spot = (u) => { const d = Math.max(1.001, u * turn), whole = Math.floor(d), f = d - whole; return { whole, h: [f * (f - 1) * (f - 2) / -6, (f + 1) * (f - 1) * (f - 2) / 2, (f + 1) * f * (f - 2) / -2, (f + 1) * f * (f - 1) / 6] }; };
      const wide = 0.02 * turn / 2; // a pickup feels a stretch of the string, not a point: about a fiftieth of its length (chosen)
      return { k, s, loops: [new Loop(size, s.chain), new Loop(size, s.chain)], on: 0, fret: 0, bend: 0, hand: 0, have: { fret: 0, bend: 0, hand: 0 }, bridge: spot(pickups.bridge[k]), neck: spot(pickups.neck[k]),
        soft: Math.exp(-TAU * Math.min(0.45, 0.44 / Math.max(1, 2 * wide))), softened: 0, scrape: 0, squeak: shape(biquad(), 'band', rate, 1500 + 260 * k, 2.2) };
    });
    this.set = { pickup: 0, volume: 1, tone: 1, level: 1 }; this.live = { neck: 0, bridge: 1, volume: 1, tone: 1 }; this.loudness = 1;
    this.sum = new Float64Array(SEGMENT); this.wood = new Float64Array(SEGMENT);
    this.coil = { i: 0, v: 0, t: 0, last: 0, m: new Float64Array(12) };
    const f = (kind, hz, Q, dB) => shape(biquad(), kind, rate, hz, Q, dB);
    // the amplifier's tone controls and an open cabinet with a twelve inch speaker, in five strokes (chosen after how such curves usually run)
    this.amp = [f('high', 78, 0.85), f('peak', 430, 0.7, -4.5), f('peak', 2600, 0.9, 4), f('low', Math.min(5200, rate * 0.4), 0.54), f('low', Math.min(5200, rate * 0.4), 1.31)];
    const tones = BODY[body] || BODY.solid; this.bodyGain = tones.gain; this.tones = tones.tones.map(([hz, Q, g]) => ({ q: f('band', hz, Q), g }));
    this.room = [1013, 1301, 1559, 1901].map((n) => { const len = Math.round(n * rate / 48000); return { line: new Float64Array(len), len, i: 0, low: 0, g: 10 ** (-3 * len / rate / 0.55) }; });
    this.before = { line: new Float64Array(Math.round(0.009 * rate)), i: 0 };
    this.held = 0; this.quiet = true; this.wire(); this.settled = true;
  }
  random() { let x = this.noise; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.noise = x >>> 0; return this.noise / 2147483648 - 1; }

  // ---- what the player does ----
  // Events: { t: 'pluck', s, f, v, p, d, mute } string, fret, strength 0 to 1, distance from the saddles as a share of the open string, seconds from now
  //         { t: 'fret', s, f, how: 'hammer' | 'pull' | 'slide' | 'set', v }  { t: 'bend', s, c } c semitones  { t: 'damp', s, q } q seconds, s -1 all
  //         { t: 'control', pickup, volume, tone, level } pickup 0 bridge, 1 both, 2 neck        { t: 'stop' } everything silent now
  //         { t: 'setup', ... } how this very guitar is put together (below)
  handle(e) { const at = this.frame + Math.max(0, Math.round((e.d || 0) * this.rate)); if (e.d > 0) { let i = this.queue.length; while (i && this.queue[i - 1].at > at) i--; this.queue.splice(i, 0, { at, e }); } else this.act(e); }
  act(e) {
    if (e.t === 'control') { for (const k of ['pickup', 'volume', 'tone', 'level']) if (Number.isFinite(e[k])) this.set[k] = Math.min(k === 'pickup' ? 2 : 1, Math.max(0, e[k])); this.settled = false; return; }
    if (e.t === 'setup') { this.setup(e); return; }
    if (e.t === 'stop') { this.queue.length = 0; for (const s of this.strings) for (const l of s.loops) if (l.awake) { l.fadeBy = 1 / (GONE * this.rate); } return; }
    if (e.t === 'damp') { for (const s of e.s < 0 || e.s == null ? this.strings : [this.strings[e.s]]) if (s) { s.hand = e.q || DAMP.touch; this.follow(s); } if (e.s < 0 || e.s == null) this.queue = this.queue.filter((q) => q.e.t !== 'pluck' || q.at > this.frame + STRUM * this.rate); return; } // (and the rest of a strum still on its way)
    const s = this.strings[e.s]; if (!s) return;
    const strength = Math.min(1, Math.max(0.05, e.v ?? 0.7)), fret = Math.min(24, Math.max(0, Math.round(e.f ?? s.fret)));
    if (e.t === 'bend') { s.bend = Math.min(2, Math.max(-0.5, e.c || 0)); this.follow(s); } else if (e.t === 'pluck') this.pluck(s, fret, strength, e.p ?? 0.17, e.mute ? DAMP.mute : 0); else if (e.t === 'fret') this.stop(s, fret, e.how || 'set', strength);
  }
  // The guitar of the kit is as its builder left it (kit-voice.js); any other never hears of this. What is left out stays as it was.
  // cents [6]: how far each open string is off its pitch, the thick one first; may be sent while it rings, it follows. heard { bridge, neck }: how loud each
  // pickup is at the lever's three places, null: as it should be. lean { bridge, neck }: the same for each string, [6] each. slip: cents a struck string sinks
  setup(e) {
    if (e.cents) this.strings.forEach((s, k) => { const to = Math.min(200, Math.max(-400, +e.cents[k] || 0)); if (to !== (s.off || 0)) { s.off = to; s.have.bend = NaN; this.follow(s); } });
    if ('heard' in e) { this.heard = e.heard; this.settled = false; } if ('lean' in e) this.strings.forEach((s, k) => { s.lean = e.lean && [e.lean.bridge[k], e.lean.neck[k]]; }); if ('slip' in e) this.slip = Math.min(60, Math.max(0, +e.slip || 0));
  }
  design(s) { return design(this.rate, s.k, s.fret, 100 * s.bend + (s.off || 0) - (s.sunk || 0), s.hand); }
  pluck(s, fret, strength, at, hand) {
    const old = s.loops[s.on]; if (old.awake && !old.fadeBy) old.fadeBy = 1 / (GONE * this.rate); // the pick stops what still rang and lets go again
    s.on = 1 - s.on; const l = s.loops[s.on]; l.clear();
    s.fret = fret; s.bend = 0; s.hand = hand; s.have.fret = fret; s.have.bend = 0; s.have.hand = hand; s.sunk = 0;
    const d = this.design(s); l.settle(d); l.awake = true; this.quiet = false;
    this.push(l, 1, d.turn, Math.min(0.97, Math.max(0.03, at / share(fret))), pickEdge(strength), 0.62 * strength ** 1.25);
    l.pickSound = 0.05 * strength * strength;
    if (this.slip) { s.sunk = this.slip * strength; l.toward(this.design(s), Math.round(0.16 * this.rate), false); }
  }
  // A new wave into the loop: kind 1 a pluck at the share `at` of the swinging length, kind 2 a blow at the fret.
  push(l, kind, turn, at, rounding, force) {
    l.kind = kind; l.turn = turn; l.at = at; l.round = Math.max(1.5, Math.min(rounding * this.rate, turn * 0.3)); l.force = force;
    l.start = kind === 1 ? l.round / Math.PI * Math.acos(1 - 2 * at) : 0; l.t = 0; // (begin and end where the wave is zero: no step of its own)
  }
  stop(s, fret, how, strength) {
    const l = s.loops[s.on], from = s.fret; s.fret = fret; if (!l.awake || fret === from) { s.have.fret = fret; return; }
    if (how !== 'set') s.hand = 0;
    this.follow(s); const turn = this.rate / OPEN_HZ[s.k] * share(fret);
    if (how === 'hammer') this.push(l, 2, turn, 0, 0.0006, 0.42 * strength); else if (how === 'pull') this.push(l, 1, turn, Math.min(0.95, share(from) / share(fret)), 0.0006, 0.34 * strength);
    if (how === 'slide' && s.s.wound) s.scrape = Math.min(1, s.scrape + 0.6) * s.s.wound;
  }
  follow(s) { // lead the ringing loop to what the player now holds; a change of fret waits until the one before is through (a few thousandths of a second)
    const l = s.loops[s.on], h = s.have; if (!l.awake) { h.fret = s.fret; h.bend = s.bend; h.hand = s.hand; return; }
    if (l.mix < 1 || (h.fret === s.fret && h.bend === s.bend && h.hand === s.hand)) return;
    const jump = h.fret !== s.fret; h.fret = s.fret; h.bend = s.bend; h.hand = s.hand;
    l.toward(this.design(s), Math.round((jump ? CROSS : BEND_TIME) * this.rate), jump);
  }

  // ---- one string, n samples, added to what the pickups and the wood get ----
  // (the bridge pickup is wound a little hotter, as usual, because the string moves less there)
  ring(s, l, n) {
    const { up, side, heard, mask, passUp, passSide, chain, tapUp, tapSide } = l, { bridge, neck, soft } = s, nb = bridge.h, nn = neck.h, toNeck = this.live.neck * (s.lean ? s.lean[1] : 1), toBridge = 1.25 * this.live.bridge * (s.lean ? s.lean[0] : 1), level = s.s.level, { sum, wood } = this;
    let { w, lowUp, lowSide, a, b, bSide, c } = l, peak = 0, softened = l === s.loops[s.on] ? s.softened : l.softened || 0;
    let wholeUp = 0, wholeSide = 0;
    for (let i = 0; i < n; i++) {
      let x, z;
      if (l.ramp > 0) {
        l.delay += l.dDelay; l.delaySide += l.dSide; a += l.da; b += l.db; bSide += l.dbSide; c += l.dc;
        x = read6(up, mask, w, l.delay); z = read6(side, mask, w, l.delaySide);
        if (l.mix < 1) { const m = 0.5 - 0.5 * Math.cos(Math.PI * l.mix); x = x * m + (1 - m) * read6(up, mask, w, l.oldUp); z = z * m + (1 - m) * read6(side, mask, w, l.oldSide); l.mix = Math.min(1, l.mix + l.mixBy); }
        if (--l.ramp === 0) { l.settle(l.aim); a = l.a; b = l.b; bSide = l.bSide; c = l.c; }
      } else {
        if (!l.fixed) { wholeUp = Math.floor(l.delay); taps(tapUp, l.delay - wholeUp); wholeSide = Math.floor(l.delaySide); taps(tapSide, l.delaySide - wholeSide); l.wholeUp = wholeUp; l.wholeSide = wholeSide; l.fixed = true; } else { wholeUp = l.wholeUp; wholeSide = l.wholeSide; }
        let j = w - wholeUp + 2; x = tapUp[0] * up[j & mask] + tapUp[1] * up[(j - 1) & mask] + tapUp[2] * up[(j - 2) & mask] + tapUp[3] * up[(j - 3) & mask] + tapUp[4] * up[(j - 4) & mask] + tapUp[5] * up[(j - 5) & mask];
        j = w - wholeSide + 2; z = tapSide[0] * side[j & mask] + tapSide[1] * side[(j - 1) & mask] + tapSide[2] * side[(j - 2) & mask] + tapSide[3] * side[(j - 3) & mask] + tapSide[4] * side[(j - 4) & mask] + tapSide[5] * side[(j - 5) & mask];
      }
      lowUp = b * x + a * lowUp; lowSide = bSide * z + a * lowSide; x = lowUp; z = lowSide;
      for (let m = 0; m < chain; m++) { const p = c * x + passUp[m]; passUp[m] = x - c * p; x = p; const q = c * z + passSide[m]; passSide[m] = z - c * q; z = q; }
      if (l.kind) { // the new wave goes in during one swing
        const t = l.t + l.start; let e;
        if (l.kind === 1) e = edge(t / l.round) - edge((t - l.at * l.turn) / l.round) + edge((t - l.turn) / l.round) - l.at; else e = t / l.turn - edge((t - l.turn / 2) / l.round + 0.5);
        e *= l.force; x += e; z += 0.7 * e; if (++l.t >= l.turn) l.kind = 0;
      }
      if (l.pickSound > 1e-5) { x += l.pickSound * this.random(); l.pickSound *= 0.985; }
      up[w & mask] = x; side[w & mask] = z; const y = x + SIDE.heard * z; heard[w & mask] = y;
      let j = w - bridge.whole + 1; let out = toBridge * (y - nb[0] * heard[j & mask] - nb[1] * heard[(j - 1) & mask] - nb[2] * heard[(j - 2) & mask] - nb[3] * heard[(j - 3) & mask]);
      j = w - neck.whole + 1; out += toNeck * (y - nn[0] * heard[j & mask] - nn[1] * heard[(j - 1) & mask] - nn[2] * heard[(j - 2) & mask] - nn[3] * heard[(j - 3) & mask]);
      softened = out + soft * (softened - out);
      let g = level; if (l.fadeBy) { l.fade -= l.fadeBy; if (l.fade <= 0) { l.fade = 0; g = 0; } else g *= l.fade * l.fade * (3 - 2 * l.fade); }
      sum[i] += g * softened; wood[i] += g * y;
      const size = y < 0 ? -y : y; if (size > peak) peak = size; w++;
    }
    l.w = w >= 1 << 30 ? (w & mask) + l.size : w; l.lowUp = lowUp; l.lowSide = lowSide; l.a = a; l.b = b; l.bSide = bSide; l.c = c; l.peak = peak; l.softened = softened; if (l === s.loops[s.on]) s.softened = softened;
    if (peak < STILL && !l.kind) l.still += n; else l.still = 0;
    if ((l.fadeBy && l.fade === 0) || l.still > l.size) l.clear(); // silent: put to rest, exactly zero (no endless tail of tiny numbers)
  }

  // ---- pickups, knobs, cable: a coil in series, the tone branch, the volume pot, the cable ----
  wire() {
    const { henry, ohm, cable, pot, amp, cap } = WIRING, { tone, volume, neck, bridge } = this.live, both = 1 + Math.min(neck, bridge) * 2; // two pickups side by side halve coil and wire
    const L = henry / both, R = ohm / both, Rt = 300 + pot * tone ** 2.5, turn = volume ** 2.2, Ra = 60 + pot * (1 - turn), Rb = 1 / (1 / (60 + pot * turn) + 1 / amp), G = 1 / (1 / Rt + 1 / Ra), h = 0.5 / this.rate;
    // state: current in the coil, charge of the cable, charge of the tone capacitor; the node between them follows from those
    const A = [[-(R + G) / L, -G / Ra / L, -G / Rt / L], [G / Ra / cable, (G / Ra / Ra - 1 / Ra - 1 / Rb) / cable, G / Ra / Rt / cable], [G / Rt / cap, G / Rt / Ra / cap, (G / Rt / Rt - 1 / Rt) / cap]], B = [1 / L, 0, 0];
    // the trapezoid rule: x' = M x + N (u + u'), M = (1 - hA)^-1 (1 + hA), N = (1 - hA)^-1 h B
    const row = A.map((r, i) => [...r.map((v, j) => (i === j ? 1 : 0) - h * v), ...r.map((v, j) => (i === j ? 1 : 0) + h * v), h * B[i]]);
    for (let i = 0; i < 3; i++) { const p = row[i][i]; for (let j = 0; j < 7; j++) row[i][j] /= p; for (let k = 0; k < 3; k++) if (k !== i) { const f = row[k][i]; for (let j = 0; j < 7; j++) row[k][j] -= f * row[i][j]; } }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) this.coil.m[4 * i + j] = row[i][3 + j];
  }

  // `lead`: also what goes down the guitar's lead, before the amplifier and the room (one side, for the pedals: guitar-pedals.js)
  process(left, right = null, n = left.length, lead = null) {
    if (!(left.length >= n)) n = left.length;
    for (let done = 0; done < n;) {
      while (this.queue.length && this.queue[0].at <= this.frame) this.act(this.queue.shift().e);
      let step = Math.min(SEGMENT, n - done); if (this.queue.length) step = Math.min(step, Math.max(1, this.queue[0].at - this.frame));
      if (this.quiet) { left.fill(0, done, done + step); if (right) right.fill(0, done, done + step); if (lead) lead.fill(0, done, done + step); if (!this.settled) this.knobs(1); this.loudness = this.set.level; } else this.segment(left, right, done, step, lead);
      this.frame += step; done += step;
    }
  }
  knobs(part) { // the switch and the knobs glide to where they were turned
    const { live, set } = this, go = (k, to) => { live[k] += (to - live[k]) * part; if (Math.abs(to - live[k]) < 1e-4) live[k] = to; return live[k] === to; };
    const place = Math.round(set.pickup), there = [go('bridge', (this.heard?.bridge || [1, 0.5, 0])[place]), go('neck', (this.heard?.neck || [0, 0.5, 1])[place]), go('volume', set.volume), go('tone', set.tone)];
    this.settled = there.every(Boolean); this.wire();
  }
  segment(left, right, from, n, lead = null) {
    const { sum, wood, coil, amp, tones, room, before } = this; sum.fill(0, 0, n); wood.fill(0, 0, n);
    if (!this.settled) this.knobs(1 - Math.exp(-n / this.rate / 0.02));
    let ringing = false;
    for (const s of this.strings) {
      for (const l of s.loops) if (l.awake) { ringing = true; this.ring(s, l, n); }
      const l = s.loops[s.on]; if (l.awake && l.mix >= 1) this.follow(s);
      if (s.scrape > 1e-4) { ringing = true; for (let i = 0; i < n; i++) { sum[i] += pass(s.squeak, 0.05 * s.scrape * this.random()); s.scrape *= 1 - 45 / this.rate; } } else if (s.scrape) { s.scrape = 0; s.squeak.x = s.squeak.y = 0; }
    }
    const m = coil.m, level = this.set.level, turn = 1 - Math.exp(-1 / (0.012 * this.rate)), release = 1 - Math.exp(-1 / (0.16 * this.rate)), attack = 1 - Math.exp(-1 / (0.0008 * this.rate)); let loud = 0, tail = 0;
    for (let i = 0; i < n; i++) {
      const u = sum[i], uu = u + coil.last, ci = coil.i, cv = coil.v, ct = coil.t; coil.last = u;
      coil.i = m[0] * ci + m[1] * cv + m[2] * ct + m[3] * uu; coil.v = m[4] * ci + m[5] * cv + m[6] * ct + m[7] * uu; coil.t = m[8] * ci + m[9] * cv + m[10] * ct + m[11] * uu; if (lead) lead[from + i] = coil.v;
      // a valve that is hardly pushed: bends a little more one way than the other
      let x = (Math.tanh(0.55 * coil.v + 0.12) - 0.119427) * 1.8445; for (let k = 0; k < 5; k++) x = pass(amp[k], x);
      let y = 0; const f = wood[i]; for (let k = 0; k < tones.length; k++) y += tones[k].g * pass(tones[k].q, f);
      x += this.bodyGain * y;
      // the room: four echoes that feed each other, soon gone, duller as they go
      const wet = before.line[before.i]; before.line[before.i] = x; if (++before.i >= before.line.length) before.i = 0;
      const r0 = room[0], r1 = room[1], r2 = room[2], r3 = room[3], o0 = r0.line[r0.i], o1 = r1.line[r1.i], o2 = r2.line[r2.i], o3 = r3.line[r3.i], half = 0.5 * (o0 + o1 + o2 + o3);
      this.into(r0, wet + o0 - half); this.into(r1, wet + o1 - half); this.into(r2, wet + o2 - half); this.into(r3, wet + o3 - half);
      let L = 0.8 * x + 0.095 * (o0 + o2), Rr = 0.8 * x + 0.095 * (o1 + o3);
      // the limiter: rides down what is too loud, and rounds off what is left, so that no sample ever passes 0.8
      const big = Math.max(Math.abs(L), Math.abs(Rr)); this.held += (big - this.held) * (big > this.held ? attack : release);
      this.loudness += (level - this.loudness) * turn; const g = this.loudness * (this.held > 0.42 ? (0.42 / this.held) ** 0.75 : 1); L = roundOff(L * g); Rr = roundOff(Rr * g);
      if (right) { left[from + i] = L; right[from + i] = Rr; } else left[from + i] = 0.5 * (L + Rr);
      if (big > loud) loud = big; const t = Math.abs(half); if (t > tail) tail = t;
    }
    if (!ringing && loud < 1e-6 && tail < 1e-6) this.rest();
  }
  into(r, x) { r.low += (x * r.g - r.low) * 0.62; r.line[r.i] = r.low; if (++r.i >= r.len) r.i = 0; }
  rest() { // nothing sounds: every memory to exactly zero
    this.quiet = true; this.held = 0; Object.assign(this.coil, { i: 0, v: 0, t: 0, last: 0 }); for (const q of [...this.amp, ...this.tones.map((t) => t.q)]) q.x = q.y = 0;
    for (const r of this.room) { r.line.fill(0); r.low = 0; } this.before.line.fill(0); for (const s of this.strings) s.softened = 0;
  }
}
const roundOff = (x) => { const size = x < 0 ? -x : x; if (size < 0.55) return x; const y = 0.55 + 0.25 * Math.tanh((size - 0.55) / 0.25); return x < 0 ? -y : y; };

// ---- on the audio thread ----
/* global AudioWorkletProcessor, registerProcessor, sampleRate, currentFrame */
if (typeof registerProcessor === 'function' && typeof AudioWorkletProcessor === 'function') {
  registerProcessor('studio-guitar', class extends AudioWorkletProcessor {
    constructor(options) {
      super(); this.voice = new GuitarVoice(sampleRate, options.processorOptions || {}); this.alive = true; this.lead = -Infinity;
      // An event may say `at`, a moment of the context's clock, in place of `d`: then it does not matter which block its message meets.
      this.port.onmessage = ({ data }) => { if (data === 'end') { this.alive = false; return; } const here = (this.lead > -Infinity ? this.lead + this.voice.frame : currentFrame) / sampleRate; for (const e of data) this.voice.handle(e.at === undefined ? e : { ...e, d: Math.max(0, e.at - here) }); };
    }
    process(inputs, [out, lead]) { this.lead = Math.max(this.lead, currentFrame - this.voice.frame); /* (the most: a busy Chrome tells two blocks running the same frame, though none is lost) */ if (out && out[0]) this.voice.process(out[0], out[1] || null, out[0].length, lead?.[0] || null); return this.alive; }
  });
}
