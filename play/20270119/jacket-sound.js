// What KEEP YOUR COOL (jacket) sounds like. Everything is worked out by Web Audio, no recording: one engine, the wind of the ride, the air of the three climates (dry
// wind, a howling storm, a mountain that rumbles and cracks), the fans of the module, cold and warm air in the jacket, tyres; and short words for what happens.
// The next climate is heard before one is in it. levels() is the whole mapping from the state to these voices, without any sound. tools/studio-play-20270119/jacket.md
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const HEARD = 260; // m: from here on one hears the next climate

// Six gears, close together: the revs fall at each change, so that the ear hears the speed grow. To: { gear 0 to 5, revs 0 to 1 }
const GEARS = [11, 18, 25.5, 33, 41, 52];
export function gearAt(speed, was = 0) { let gear = clamp(was, 0, 5); while (gear < 5 && speed > GEARS[gear] * 0.97) gear += 1; while (gear > 0 && speed < GEARS[gear - 1] * 0.86) gear -= 1; return { gear, revs: clamp(0.16 + 0.84 * speed / GEARS[gear]) }; }

// air: how much of { desert, blizzard, volcano } one hears at this place, 0 to 1 each
export function airs({ from, to, change, strength = 1, more = 0, next, far }) {
  const out = { desert: 0, blizzard: 0, volcano: 0 }, m = smooth(0.35, 0.75, change); out[from] += 1 - m; out[to] += m * (0.8 + 0.2 * Math.min(1.4, strength)) * (1 + 0.3 * more);
  if (next && far < HEARD) out[next] += (next === 'desert' ? 0.2 : 0.55) * (1 - far / HEARD) ** 1.6; return out;
}
export function levels({ state, where, phase, push = 0, gear = 0, speed = 0 }) {
  const j = state.jacket, on = phase === 'running', idle = phase === 'countdown' || phase === 'start', g = gearAt(speed, gear), legs = where.leg, was = where.was ?? legs.name, cold = Math.max(0, -j.lever), warm = Math.max(0, j.lever);
  return {
    level: on ? 1 : phase === 'countdown' ? 0.8 : phase === 'done' ? 0.45 : phase === 'attract' ? 1 : 0, gear: g.gear, revs: idle ? 0.10 : g.revs, foot: idle ? 0.12 : state.down ? 0 : state.flying ? 0.9 : clamp(0.55 + push * 0.12, 0.12, 1), speed, last: state.last || 0,
    air: airs({ from: was, to: legs.name, change: where.c.change, strength: legs.strength, more: where.c.more, next: where.next?.name, far: where.far }), rough: state.rough || state.scraping ? 1 : 0, scrape: state.scraping ? 1 : 0, ground: state.flying || state.down ? 0 : 1, slide: state.down > 0.4 ? 1 : 0,
    fans: clamp(0.22 + 0.78 * Math.abs(j.lever)), howl: state.overheated ? 1 : 0, cold: cold * clamp(1 - j.hot * 0.6), warm, shiver: clamp((-j.body - 0.5) * 2.5), dull: clamp((Math.abs(j.body) - 0.38) * 1.2) * 0.7, boost: state.boost ? 1 : 0, ice: state.ice ? 1 : 0,
  };
}

function hiss(context) { const b = context.createBuffer(1, 3 * context.sampleRate, context.sampleRate), d = b.getChannelData(0); let s = 7654321; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; } return b; }
// Small cracks at uneven times: stones and lava that cools. Two and a half seconds that never sound the same, because two copies run at two speeds.
function crackle(context) { const rate = context.sampleRate, b = context.createBuffer(1, 5 * rate, rate), d = b.getChannelData(0); let s = 99; const r = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; for (let k = 0; k < 70; k++) { const at = Math.floor(r() * (d.length - rate * 0.06)), size = 0.12 + 0.88 * r() ** 3, long = rate * (0.003 + 0.022 * r()), f = 300 + 1900 * r(); for (let i = 0; i < long * 3; i++) d[at + i] += size * Math.exp(-i / long) * (0.6 * (2 * r() - 1) + 0.4 * Math.sin(i * f * 6.283 / rate)); } return b; }
// Two cylinders, firing unevenly: a low thump with the half orders strong.
function wave(context, rough) { const n = 26, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) { const fire = k % 2 === 0; im[k] = (fire ? 1 : 0.62 * rough) / Math.pow(k / 2 + 0.3, 1.12); re[k] = im[k] * Math.sin(k * 1.9) * 0.7; } return context.createPeriodicWave(re, im); }
const bite = (context, k) => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } const s = context.createWaveShaper(); s.curve = c; s.oversample = '2x'; return s; };

export function running(context, out) {
  const T = (p, v, t = 0.05) => p.setTargetAtTime(v, context.currentTime, t), node = (type, set) => { const f = context.createBiquadFilter(); f.type = type; Object.entries(set).forEach(([k, v]) => { f[k].value = v; }); return f; }, gain = (v = 0) => { const g = context.createGain(); g.gain.value = v; return g; }, chain = (...all) => { all.reduce((a, b) => (a.connect(b), b)); return all.at(-1); };
  const noise = hiss(context), loop = (rate = 1, buffer = noise) => { const s = context.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; s.start(0, (rate * 1.37) % 2); return s; }, osc = (type, f) => { const o = context.createOscillator(); if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type); o.frequency.value = f; o.start(); return o; };
  const bus = gain(1), limit = context.createDynamicsCompressor(); limit.threshold.value = -15; limit.ratio.value = 4; limit.attack.value = 0.005; limit.release.value = 0.2; const soft = node('lowpass', { frequency: 16000, Q: 0.3 }), all = gain(0); chain(bus, soft, limit, all, out); // (soft: too hot or too cold, and the world sounds farther away)
  // ---- the engine
  const a = osc(wave(context, 1), 30), b = osc(wave(context, 0.6), 30), low = osc('triangle', 30), sum = gain(0.5), bG = gain(0.5), lowG = gain(0.36), box = node('peaking', { frequency: 240, Q: 1, gain: 6 }), pipe = node('peaking', { frequency: 820, Q: 1.0, gain: 8 }), open = node('lowpass', { frequency: 500, Q: 0.8 }), eng = gain(0); b.detune.value = 8; a.connect(sum); chain(b, bG, sum); chain(low, lowG, sum); chain(sum, bite(context, 2.4), box, pipe, open, eng, bus);
  const inlet = node('bandpass', { frequency: 700, Q: 0.7 }), inletG = gain(0); chain(loop(0.9), inlet, inletG, bus);
  // ---- the ride's own wind and the tyres
  const windF = node('lowpass', { frequency: 400, Q: 0.3 }), wind = gain(0); chain(loop(1.03), windF, wind, bus); const rollF = node('bandpass', { frequency: 240, Q: 0.6 }), roll = gain(0); chain(loop(0.7), rollF, roll, bus); const gritF = node('bandpass', { frequency: 1500, Q: 0.5 }), grit = gain(0), gritAm = gain(0), gritLfo = osc('square', 31); chain(loop(0.55), gritF, grit, bus); chain(gritLfo, gritAm, grit.gain);
  // ---- three airs
  const pan = (v) => { const p = context.createStereoPanner(); p.pan.value = v; return p; }, wander = (param, f, much) => { const o = osc('sine', f), g = gain(much); chain(o, g, param); return g; };
  const dry = gain(0), dryF = node('bandpass', { frequency: 520, Q: 0.7 }); chain(loop(0.81), dryF, dry, bus); wander(dryF.frequency, 0.13, 190); const sandF = node('highpass', { frequency: 5200, Q: 0.3 }), sand = gain(0); chain(loop(1.2), sandF, sand, bus);
  const storm = gain(0); storm.connect(bus); for (const [f, q, level, side, slow, wide] of [[430, 9, 1.5, -0.55, 0.17, 130], [690, 11, 1.25, 0.6, 0.23, 210], [1180, 13, 0.7, 0.1, 0.31, 330]]) { const v = node('bandpass', { frequency: f, Q: q }), g = gain(level); chain(loop(0.6 + f / 1500), v, g, pan(side), storm); wander(v.frequency, slow, wide); wander(g.gain, slow * 1.7, level * 0.45); } const body = node('lowpass', { frequency: 900, Q: 0.3 }), bodyG = gain(0.50); chain(loop(0.93), body, bodyG, storm); wander(body.frequency, 0.29, 420); const flakes = node('highpass', { frequency: 6500, Q: 0.3 }), flakesG = gain(0.10); chain(loop(1.31), flakes, flakesG, storm);
  const deep = gain(0); deep.connect(bus); const rumF = node('lowpass', { frequency: 95, Q: 0.9 }), rumG = gain(2.6); chain(loop(0.37), rumF, rumG, deep); wander(rumG.gain, 0.21, 1.1); wander(rumF.frequency, 0.11, 30); const roarF = node('bandpass', { frequency: 210, Q: 0.8 }), roarG = gain(0.55); chain(loop(0.51), roarF, roarG, deep); wander(roarG.gain, 0.37, 0.28); const burst = crackle(context); for (const [rate, side] of [[1, -0.5], [0.77, 0.5]]) { const g = gain(0.55); chain(loop(rate, burst), g, pan(side), deep); }
  // ---- the module on the rider's back: two fans, what they blow, the cloth
  const fanA = osc('sawtooth', 150), fanB = osc('sawtooth', 153), fanF = node('bandpass', { frequency: 620, Q: 1.1 }), fanG = gain(0), blades = node('bandpass', { frequency: 1500, Q: 0.8 }), bladesG = gain(0); fanA.connect(fanF); fanB.connect(fanF); chain(fanF, fanG, bus); chain(loop(1.1), blades, bladesG, bus);
  const coolF = node('highpass', { frequency: 4200, Q: 0.5 }), cool = gain(0); chain(loop(1.4), coolF, cool, bus); const heatF = node('bandpass', { frequency: 380, Q: 0.7 }), heat = gain(0); chain(loop(0.66), heatF, heat, bus); const clothF = node('bandpass', { frequency: 2100, Q: 0.7 }), cloth = gain(0), clothAm = gain(0), beat = osc('sine', 13); chain(loop(0.87), clothF, cloth, bus); chain(beat, clothAm, cloth.gain);
  let gear = 0, cut = 0;
  return { all, set(v) {
    if (v.gear !== gear) { cut = v.gear > gear ? 0.09 : 0.05; gear = v.gear; } else cut = Math.max(0, cut - (v.dt || 0)); const f = mix(17, 68, v.revs) * (1 + 0.06 * v.last), foot = cut > 0 ? 0 : v.foot, q = clamp(v.speed / 45), { air } = v;
    T(all.gain, v.level * 0.2, 0.12); /* (it stood 9 LU above the other games) */ T(soft.frequency, mix(16000, 1500, v.dull), 0.25);
    T(a.frequency, f, 0.03); T(b.frequency, f, 0.03); T(low.frequency, f * 2, 0.03); T(open.frequency, mix(330, 900, v.revs) + foot * mix(500, 2600, v.revs), 0.05); T(eng.gain, 0.76 * (0.12 + 0.17 * foot + 0.05 * v.revs) * (cut > 0 ? 0.3 : 1), cut > 0 ? 0.008 : 0.05); T(sum.gain, 0.34 + 0.36 * foot, 0.05); T(inlet.frequency, 420 + 1100 * v.revs, 0.06); T(inletG.gain, 0.035 * foot * (0.3 + v.revs), 0.05);
    T(windF.frequency, mix(260, 2300, q * q) * (1 + 0.2 * v.boost), 0.1); T(wind.gain, 0.27 * q * q * (1 + 0.35 * v.boost), 0.1); T(rollF.frequency, 160 + 230 * q, 0.1); T(roll.gain, 0.10 * clamp(v.speed / 22) * v.ground * (1 - 0.5 * v.ice), 0.03); T(gritF.frequency, air.blizzard > 0.5 ? 2600 : 1400, 0.1); const r = Math.max(v.rough * clamp(v.speed / 12), v.slide * 0.9) * (v.slide ? 1 : v.ground); T(grit.gain, 0.34 * r, 0.03); T(gritAm.gain, 0.16 * r, 0.03); T(gritLfo.frequency, 14 + 26 * q, 0.1);
    T(dry.gain, 0.5 * air.desert, 0.2); T(sand.gain, 0.022 * air.desert, 0.2); T(storm.gain, 1.45 * air.blizzard, 0.15); T(deep.gain, 0.62 * air.volcano, 0.2);
    const spin = mix(120, 205, v.fans) * (1 + 0.42 * v.howl); T(fanA.frequency, spin, 0.35); T(fanB.frequency, spin * 1.017, 0.35); T(fanF.frequency, spin * 3.6, 0.35); T(fanG.gain, 0.030 * v.fans * v.fans + 0.075 * v.howl, 0.3); T(bladesG.gain, 0.055 * v.fans * v.fans + 0.10 * v.howl, 0.3); T(blades.frequency, 1100 + 900 * v.fans + 700 * v.howl, 0.3); T(cool.gain, 0.060 * v.cold, 0.12); T(heat.gain, 0.30 * v.warm, 0.12); T(cloth.gain, 0.10 * v.shiver, 0.1); T(clothAm.gain, 0.10 * v.shiver, 0.1);
  } };
}

// Short words. Names of the frame that sound like a machine in a hall ('bell', 'go', 'clunk', 'best', 'end') get the voice of a race here.
const beep = (s, f, seconds, gain, delay, type = 'triangle') => { s.tone({ freq: f, seconds, gain, attack: 0.003, delay, type }); s.tone({ freq: f * 2, seconds: seconds * 0.7, gain: gain * 0.35, attack: 0.003, delay }); };
export const WORDS = {
  bell(s, { gain, delay }) { beep(s, 440, 0.20, 0.42 * gain, delay); }, go(s, { gain, delay }) { beep(s, 880, 0.55, 0.46 * gain, delay); },
  clunk(s, { gain, delay }) { s.noise({ seconds: 0.10, gain: 0.30 * gain, freq: 700, q: 0.6, attack: 0.02, delay }); s.noise({ seconds: 0.30, gain: 0.22 * gain, freq: 2600, q: 0.5, attack: 0.12, delay: delay + 0.03 }); s.tone({ freq: 90, to: 150, seconds: 0.16, gain: 0.24 * gain, attack: 0.004, delay }); },
  best(s, { gain, delay }) { [523, 659, 784, 1047].forEach((f, k) => beep(s, f, k === 3 ? 0.8 : 0.16, 0.30 * gain, delay + 0.11 * k)); }, end(s, { gain, delay }) { [523, 784].forEach((f, k) => beep(s, f, 0.4 + 0.3 * k, 0.26 * gain, delay + 0.14 * k)); },
  // the next climate comes into sight: cold is a high pair that falls, heat a low pair that rises
  coldAhead(s, { gain, delay }) { beep(s, 988, 0.14, 0.24 * gain, delay); beep(s, 740, 0.34, 0.24 * gain, delay + 0.13); s.noise({ seconds: 1.3, gain: 0.16 * gain, freq: 900, q: 5, attack: 0.5, delay }); },
  heatAhead(s, { gain, delay }) { beep(s, 330, 0.14, 0.30 * gain, delay); beep(s, 440, 0.34, 0.30 * gain, delay + 0.13); s.tone({ freq: 46, to: 38, seconds: 1.3, gain: 0.42 * gain, attack: 0.35, delay }); },
  now(s, { gain, delay }) { for (const k of [0, 1]) beep(s, 1175, 0.09, 0.26 * gain, delay + 0.15 * k); },
  // through the border: the push of the air, then the climate's own voice
  wall(s, { gain, delay }) { s.tone({ freq: 92, to: 30, seconds: 0.75, gain: 0.85 * gain, attack: 0.012, delay }); s.noise({ seconds: 0.95, gain: 0.60 * gain, filter: 'lowpass', freq: 850, q: 0.4, attack: 0.05, delay }); s.noise({ seconds: 1.2, gain: 0.20 * gain, filter: 'highpass', freq: 3200, q: 0.4, attack: 0.10, delay: delay + 0.05 }); },
  fire(s, { gain, delay }) { s.tone({ freq: 70, to: 27, seconds: 1.1, gain: 0.95 * gain, attack: 0.02, delay }); s.noise({ seconds: 1.1, gain: 0.75 * gain, filter: 'lowpass', freq: 420, q: 0.6, attack: 0.08, delay }); s.noise({ seconds: 0.6, gain: 0.24 * gain, freq: 1300, q: 0.6, attack: 0.10, delay: delay + 0.10 }); },
  clean(s, { gain, rate, delay }) { [784, 988, 1319].forEach((f, k) => beep(s, f * rate, 0.13 + 0.10 * k, 0.21 * gain, delay + 0.07 * k)); }, good(s, { gain, rate, delay }) { beep(s, 784 * rate, 0.10, 0.20 * gain, delay); beep(s, 1047 * rate, 0.20, 0.20 * gain, delay + 0.07); },
  hot(s, { gain, delay }) { for (const k of [0, 1]) s.tone({ freq: 247, to: 233, seconds: 0.20, gain: 0.30 * gain, attack: 0.005, delay: delay + 0.22 * k, type: 'triangle' }); s.noise({ seconds: 0.5, gain: 0.10 * gain, freq: 500, q: 0.7, attack: 0.1, delay }); },
  cold(s, { gain, delay }) { for (const [k, f] of [[0, 2093], [1, 1865], [2, 1568]]) s.tone({ freq: f, seconds: 0.22, gain: 0.10 * gain, attack: 0.002, delay: delay + 0.07 * k }); s.noise({ seconds: 0.35, gain: 0.13 * gain, filter: 'highpass', freq: 5200, q: 0.5, attack: 0.004, delay }); },
  overheat(s, { gain, delay }) { s.tone({ freq: 120, to: 78, seconds: 0.13, gain: 0.42 * gain, attack: 0.002, delay }); s.noise({ seconds: 0.02, gain: 0.34 * gain, freq: 3000, q: 0.9, attack: 0.001, delay }); for (const k of [0, 1, 2]) s.tone({ freq: 622, seconds: 0.10, gain: 0.17 * gain, attack: 0.003, delay: delay + 0.12 + 0.17 * k, type: 'square' }); },
  battery(s, { gain, delay }) { s.noise({ seconds: 0.05, gain: 0.30 * gain, freq: 2100, q: 0.8, attack: 0.001, delay }); s.tone({ freq: 150, to: 620, seconds: 0.42, gain: 0.15 * gain, attack: 0.03, delay, type: 'sawtooth' }); [659, 988, 1319].forEach((f, k) => beep(s, f, 0.10 + 0.10 * k, 0.21 * gain, delay + 0.05 + 0.08 * k)); },
  close(s, { gain, delay }) { s.noise({ seconds: 0.36, gain: 0.40 * gain, freq: 800, q: 0.7, attack: 0.10, delay }); }, scorch(s, { gain, delay }) { s.noise({ seconds: 0.7, gain: 0.30 * gain, filter: 'highpass', freq: 3000, q: 0.5, attack: 0.01, delay }); s.noise({ seconds: 0.4, gain: 0.30 * gain, freq: 420, q: 0.8, attack: 0.01, delay }); },
  fall(s, { gain, delay }) { s.tone({ freq: 118, to: 40, seconds: 0.28, gain: 0.72 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.12, gain: 0.5 * gain, freq: 520, q: 0.6, attack: 0.001, delay }); s.noise({ seconds: 0.95, gain: 0.30 * gain, freq: 1700, q: 0.6, attack: 0.02, delay: delay + 0.03 }); }, up(s, { gain, delay }) { s.tone({ freq: 62, to: 148, seconds: 0.34, gain: 0.34 * gain, attack: 0.02, delay, type: 'sawtooth' }); },
  rift(s, { gain, delay }) { s.tone({ freq: 84, to: 34, seconds: 0.36, gain: 0.75 * gain, attack: 0.001, delay }); s.noise({ seconds: 0.5, gain: 0.30 * gain, freq: 1000, q: 0.6, attack: 0.01, delay }); }, land(s, { gain, delay }) { s.tone({ freq: 100, to: 44, seconds: 0.22, gain: 0.62 * gain, attack: 0.002, delay }); s.noise({ seconds: 0.10, gain: 0.26 * gain, freq: 900, q: 0.8, attack: 0.002, delay: delay + 0.01 }); },
  scrape(s, { gain, delay }) { s.noise({ seconds: 0.35, gain: 0.32 * gain, freq: 900, q: 0.6, attack: 0.01, delay }); }, last(s, { gain, delay }) { for (const k of [0, 1, 2]) beep(s, 988, 0.13, 0.26 * gain, delay + 0.16 * k); },
};
// which word belongs to which event: [name, { gain, rate }], or null
export function wordFor(e) {
  const { type } = e; if (type === 'ahead') return e.climate === 'blizzard' ? ['coldAhead', {}] : e.climate === 'volcano' ? ['heatAhead', {}] : ['good', { gain: 0.8 }]; if (type === 'switch') return ['now', {}]; if (type === 'front') return e.climate === 'blizzard' ? ['wall', {}] : e.climate === 'volcano' ? ['fire', {}] : ['wall', { gain: 0.6 }];
  if (type === 'clean') return ['clean', { rate: 1 + 0.06 * Math.min(6, e.row) }]; if (type === 'comfort') return ['good', { gain: 0.8 }]; if (type === 'over') return ['good', { rate: 1.2 }]; if (type === 'record') return ['best', { gain: 0.8 }]; if (type === 'land') return ['land', { gain: clamp((e.speed || 0) / 6, 0.35, 1) }];
  return ['hot', 'cold', 'overheat', 'battery', 'close', 'scorch', 'fall', 'up', 'rift', 'scrape', 'last'].includes(type) ? [type, {}] : null;
}

export function createSound(audio) {
  const voice = audio.voice(running); let gear = 0; audio.cues(WORDS);
  return { set({ state, me, where, phase, dt, push }) { const v = levels({ state, where, phase, push, gear, speed: phase === 'countdown' ? 0 : me.speed }); gear = v.gear; v.dt = dt; voice.set(v); }, event(e) { const word = wordFor(e); if (word) audio.cue(...word); } };
}
