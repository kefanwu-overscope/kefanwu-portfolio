// What the bench sounds like, and what the finished guitar sounds like that somebody built there. Every grip has its sound, made with the frame's audio tools
// (audio.js) from what is heard of such parts: a short knock of plastic, the few high partials of a small piece of steel, a thread that bites, a plug's two
// clicks. A string is the guitar's own voice (guitar-dsp.js): it rises while it is wound. Nobody has heard any of it; levels are measured (kit.md, "Sound").
import { chance } from './kit-parts.js';
import { soundOfKit } from './kit-core.js';

// ---- the guitar's own voice, set up as the guitar is ----
export const PLAIN = Object.freeze({ t: 'setup', heard: null, lean: null, slip: 0 }), TRUE = Object.freeze([0, 0, 0, 0, 0, 0]);
export function setupOf(g) { // a guitar as kit-core.js describes it, in the words of the voice
  const { silent, places } = soundOfKit(g), at = (which, side) => places.map((list) => (silent || !list.includes(which) ? 0 : g.level[side] / list.length)), lean = (v) => TRUE.map((unused, k) => 1 + 0.8 * v * (1 - 2 * k / 5));
  return { t: 'setup', cents: [...g.cents], heard: { bridge: at('rear', 'rear'), neck: at('front', 'front') }, lean: { bridge: lean(g.lean.rear), neck: lean(g.lean.front) }, slip: g.slip };
}
export const CHORD = Object.freeze([0, 2, 2, 1, 0, 0]); // the one that rings when it is finished: E, all six strings
export const chord = (v = 0.66) => CHORD.map((f, s) => ({ t: 'pluck', s, f, v: v * (1 - 0.05 * s), p: 0.2, d: 0.034 * s }));

// ---- the bench ----
const KIND = { guard: 'clear', front: 'plastic', rear: 'plastic', shield: 'plastic', bridge: 'steel', controls: 'steel', jack: 'small', neck: 'wood' };
// a small piece of steel, struck: a few partials that do not fit together, gone in a tenth of a second
const steel = (s, f, { gain = 1, delay = 0, seconds = 0.12 } = {}) => { for (const [ratio, level, share] of [[1, 0.09, 1], [1.83, 0.06, 0.7], [2.77, 0.045, 0.45], [4.1, 0.025, 0.25]]) s.tone({ freq: f * ratio, seconds: seconds * share, gain: level * gain, attack: 0.001, delay }); s.noise({ seconds: 0.008, gain: 0.16 * gain, filter: 'highpass', freq: 4200, attack: 0.0006, delay }); };
const knock = (s, f, { gain = 1, delay = 0, seconds = 0.07, bright = 1800 } = {}) => { s.tone({ freq: f, to: 0.72 * f, seconds, gain: 0.26 * gain, attack: 0.0015, delay }); s.noise({ seconds: 0.016, gain: 0.3 * gain, freq: bright, q: 0.8, attack: 0.0008, delay }); };
const OF = {
  clear: (s, o) => { knock(s, 620, { ...o, gain: 0.55 * o.gain, seconds: 0.045, bright: 3100 }); s.tone({ freq: 1480, seconds: 0.05, gain: 0.05 * o.gain, attack: 0.001, delay: o.delay }); },
  plastic: (s, o) => knock(s, 410, { ...o, gain: 0.7 * o.gain, seconds: 0.05, bright: 2100 }), steel: (s, o) => steel(s, 1240, { ...o, gain: 0.9 * o.gain, seconds: 0.16 }), small: (s, o) => steel(s, 2350, { ...o, gain: 0.7 * o.gain, seconds: 0.09 }),
  wood: (s, o) => { knock(s, 215, { ...o, gain: 0.95 * o.gain, seconds: 0.11, bright: 950 }); s.tone({ freq: 505, seconds: 0.06, gain: 0.07 * o.gain, attack: 0.001, delay: o.delay }); },
};
export const WORDS = {
  // up from the bench: the lightest touch of what it is made of. And back: a little duller
  ...Object.fromEntries(Object.keys(OF).flatMap((kind) => [[`up-${kind}`, (s, { gain, delay }) => OF[kind](s, { gain: 0.42 * gain, delay })], [`on-${kind}`, (s, { gain, delay }) => { OF[kind](s, { gain, delay }); s.tone({ freq: 128, to: 92, seconds: 0.11, gain: 0.3 * gain, attack: 0.002, delay: delay + 0.012 }); OF[kind](s, { gain: 0.35 * gain, delay: delay + 0.052 }); }]])),
  bag(s, { gain, delay }) { for (let i = 0; i < 4; i++) s.noise({ seconds: 0.022, gain: (0.05 + 0.02 * (i % 2)) * gain, filter: 'highpass', freq: 3600 + 700 * i, attack: 0.003, delay: delay + 0.017 * i }); },
  back(s, { gain, delay }) { knock(s, 240, { gain: 0.4 * gain, delay, bright: 900 }); },
  turn(s, { gain, delay }) { s.noise({ seconds: 0.05, gain: 0.07 * gain, freq: 1500, q: 0.6, attack: 0.018, delay }); s.noise({ seconds: 0.008, gain: 0.12 * gain, freq: 2600, attack: 0.001, delay: delay + 0.05 }); },
  pour(s, { gain, delay }) { s.noise({ seconds: 0.05, gain: 0.09 * gain, filter: 'highpass', freq: 4000, attack: 0.004, delay }); for (let i = 0; i < 6; i++) steel(s, 2900 * (0.82 + 0.4 * chance(11, i)), { gain: (0.5 - 0.05 * i) * gain, delay: delay + 0.13 + 0.043 * i + 0.02 * chance(5, i), seconds: 0.07 }); },
  bite(s, { gain, rate, delay }) { s.noise({ seconds: 0.02, gain: 0.13 * gain, freq: 1900 * rate, q: 1.6, attack: 0.001, delay }); s.tone({ freq: 300 * rate, seconds: 0.03, gain: 0.05 * gain, type: 'triangle', attack: 0.001, delay }); }, // one turn of the thread
  tight(s, { gain, delay }) { s.tone({ freq: 760, to: 560, seconds: 0.06, gain: 0.05 * gain, type: 'triangle', attack: 0.004, delay }); knock(s, 175, { gain: 0.95 * gain, delay: delay + 0.045, seconds: 0.09, bright: 2500 }); steel(s, 2100, { gain: 0.32 * gain, delay: delay + 0.047, seconds: 0.06 }); },
  // it stands loose: no knock at the end, only play between two threads. Nothing on the screen says so
  loose(s, { gain, delay }) { for (const [at, level] of [[0, 1], [0.055, 0.7], [0.1, 0.4]]) steel(s, 1720, { gain: 0.3 * level * gain, delay: delay + at, seconds: 0.03 }); },
  strip(s, { gain, delay }) { for (let i = 0; i < 5; i++) s.noise({ seconds: 0.03, gain: (0.34 - 0.04 * i) * gain, freq: 2300 - 340 * i, q: 1.4, attack: 0.001, delay: delay + 0.034 * i }); s.tone({ freq: 420, to: 130, seconds: 0.2, gain: 0.12 * gain, type: 'triangle', attack: 0.003, delay }); },
  shift(s, { gain, delay }) { s.noise({ seconds: 0.16, gain: 0.26 * gain, freq: 1100, q: 1.2, attack: 0.02, delay }); steel(s, 900, { gain: 0.7 * gain, delay: delay + 0.13, seconds: 0.2 }); },
  level(s, { gain, delay }) { s.tone({ freq: 880, seconds: 0.16, gain: 0.085 * gain, attack: 0.004, delay }); s.tone({ freq: 1320, seconds: 0.12, gain: 0.045 * gain, attack: 0.004, delay: delay + 0.05 }); },
  spring(s, { gain, rate, delay }) { s.tone({ freq: 980 * rate, to: 860 * rate, seconds: 0.05, gain: 0.03 * gain, type: 'triangle', attack: 0.004, delay }); s.noise({ seconds: 0.016, gain: 0.05 * gain, freq: 2900, q: 3, attack: 0.002, delay }); },
  mouth(s, { gain, delay }) { s.noise({ seconds: 0.05, gain: 0.16 * gain, freq: 1700, q: 0.9, attack: 0.006, delay }); },
  click(s, { gain, delay }) { s.noise({ seconds: 0.007, gain: 0.5 * gain, freq: 3300, q: 1.1, attack: 0.0006, delay }); s.tone({ freq: 1150, to: 900, seconds: 0.022, gain: 0.16 * gain, attack: 0.0008, delay }); s.noise({ seconds: 0.01, gain: 0.36 * gain, freq: 1500, q: 0.9, attack: 0.0008, delay: delay + 0.028 }); s.tone({ freq: 260, to: 190, seconds: 0.05, gain: 0.18 * gain, attack: 0.001, delay: delay + 0.028 }); },
  wire(s, { gain, delay }) { s.noise({ seconds: 0.14, gain: 0.07 * gain, freq: 3300, q: 2.4, attack: 0.05, delay }); },
  tie(s, { gain, delay }) { steel(s, 1980, { gain: 0.5 * gain, delay, seconds: 0.05 }); s.tone({ freq: 118, to: 84, seconds: 0.16, gain: 0.14 * gain, type: 'triangle', attack: 0.003, delay: delay + 0.03 }); },
  slipped(s, { gain, delay }) { s.noise({ seconds: 0.18, gain: 0.12 * gain, freq: 2400, q: 1.6, attack: 0.01, delay }); s.tone({ freq: 330, to: 110, seconds: 0.18, gain: 0.07 * gain, type: 'triangle', attack: 0.004, delay }); },
  gear(s, { gain, rate, delay }) { s.noise({ seconds: 0.006, gain: 0.13 * gain, freq: 2700 * rate, q: 2, attack: 0.0006, delay }); },
  snap(s, { gain, delay }) { s.noise({ seconds: 0.02, gain: 0.5 * gain, filter: 'highpass', freq: 2500, attack: 0.0006, delay }); s.tone({ freq: 1500, to: 180, seconds: 0.26, gain: 0.16 * gain, type: 'triangle', attack: 0.001, delay }); knock(s, 230, { gain: 0.6 * gain, delay: delay + 0.05 }); },
  intune(s, { gain, delay }) { s.tone({ freq: 1318, seconds: 0.2, gain: 0.05 * gain, attack: 0.004, delay }); s.tone({ freq: 1976, seconds: 0.26, gain: 0.035 * gain, attack: 0.004, delay: delay + 0.06 }); },
  no(s, { gain, delay }) { s.tone({ freq: 168, to: 88, seconds: 0.17, gain: 0.42 * gain, attack: 0.002, delay }); s.noise({ seconds: 0.04, gain: 0.34 * gain, filter: 'lowpass', freq: 700, attack: 0.001, delay }); },
  lift(s, { gain, delay }) { s.noise({ seconds: 0.7, gain: 0.05 * gain, freq: 620, q: 0.5, attack: 0.3, delay }); },
  // what is loose on the finished guitar: screws that buzz with a hard stroke, a jack that crackles now and then
  rattle(s, { gain, delay }) { for (let i = 0; i < 9; i++) s.noise({ seconds: 0.012, gain: 0.16 * gain * (1 - i / 10), freq: 2300 + 500 * (i % 3), q: 2.2, attack: 0.001, delay: delay + 0.012 + 0.0243 * i }); },
  crackle(s, { gain, delay }) { let at = 0; for (let i = 0; i < 6; i++) { at += 0.012 + 0.05 * Math.random(); s.noise({ seconds: 0.004 + 0.012 * Math.random(), gain: (0.12 + 0.2 * Math.random()) * gain, filter: 'highpass', freq: 1200, attack: 0.0004, delay: delay + at }); } },
};

// ctx.audio: the frame's. string(events): to the guitar's voice, once there is one.
export function createSounds(ctx, string) {
  const { audio } = ctx, cue = (name, options) => audio.cue(`kit-${name}`, options); audio.cues(Object.fromEntries(Object.entries(WORDS).map(([name, make]) => [`kit-${name}`, make]))); let threads = 0, wound = 0, sent = '', stroke = 0;
  // the tuning as the bench has it: the voice follows while a string rings
  const tuned = (s, plain = false) => { const cents = s.strings.map((one) => (one.on ? Math.round(10 * one.cents) / 10 : -220)), now = cents.join(); if (now === sent) return; sent = now; string([plain ? { ...PLAIN, cents } : { t: 'setup', cents }]); };
  return {
    fresh() { threads = wound = 0; sent = ''; },
    hear(e, s) {
      const kind = KIND[e.id];
      if (e.type === 'take') cue(e.kind === 'packet' ? 'bag' : e.kind === 'plug' ? 'up-plastic' : e.kind === 'string' ? 'wire' : `up-${kind}`); else if (e.type === 'turn') cue('turn'); else if (e.type === 'back') cue('back'); else if (e.type === 'seat') cue(`on-${kind}`); else if (e.type === 'pour') cue('pour');
      else if (e.type === 'drive') threads = 0; else if (e.type === 'started') cue('bite', { gain: 1.4, rate: 0.8 }); else if (e.type === 'low' || e.type === 'high') cue('spring', { gain: 2, rate: 0.7 }); else if (['tight', 'loose', 'strip', 'shift', 'level', 'mouth', 'click', 'slipped', 'snap'].includes(e.type)) cue(e.type);
      else if (e.type === 'string') cue('tie'); else if (e.type === 'tuned') cue('intune'); else if (e.type === 'key') cue('gear', { gain: 1.3, rate: 0.7 }); else if (e.type === 'wrong') cue('no'); else if (e.type === 'turnit' || e.type === 'closer') cue('back', { gain: 0.7 });
      if (e.type === 'snap') string([{ t: 'damp', s: e.k, q: 0.02 }]); if (e.type === 'pluck') { sent = ''; tuned(s, true); string([{ t: 'control', pickup: 1, volume: 1, tone: 1 }, { t: 'pluck', s: e.k, f: 0, v: 0.72, p: 0.19 }]); }
    },
    // what runs on: each turn of a thread that is driven, each tooth of a key that is wound, and the string that follows it
    run(s, w) {
      if (w === 'fasten' && s.driving) { const l = s.letter || s.mend[0], { p } = s.packets[l].screws[s.screw], spring = l === '1' || l === '2', n = Math.floor(p * (spring ? 13 : 17)); if (n !== threads) { threads = n; if (spring) cue('spring', { gain: 0.8 + p, rate: 0.8 + 0.5 * p }); else cue('bite', { gain: 0.7 + 0.9 * p * p, rate: 0.75 + 0.75 * p }); } }
      if (w === 'tune') { const n = Math.floor(s.strings[s.key].turned / 7); if (n !== wound) { wound = n; cue('gear', { gain: 0.6, rate: 0.9 + 0.2 * (n & 1) }); } if (s.strings.some((one) => one.ring > 0)) tuned(s); }
    },
    lift: () => cue('lift'),
    strum(g) { string([setupOf(g), { t: 'control', pickup: 1, volume: 1, tone: 1 }, ...chord()]); if (g.rattle) cue('rattle', { gain: 1, delay: 0.05 }); },
    // the played guitar's own faults: with every stroke that was hard enough
    played(events, g) { for (const e of events) { if (e.t !== 'pluck' || (e.v ?? 0.7) < 0.45) continue; const now = performance.now(); if (now - stroke < 180) continue; stroke = now; if (g.rattle) cue('rattle', { gain: Math.min(1, 0.4 + 0.2 * g.rattle) * (e.v ?? 0.7) }); if (g.crackle && g.out && Math.random() < 0.4) cue('crackle', { delay: 0.05 + 0.3 * Math.random() }); } },
  };
}
