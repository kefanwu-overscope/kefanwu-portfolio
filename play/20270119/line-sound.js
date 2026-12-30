// HOLD THE LINE: what one hears. All of it is made on the spot: two small geared motors (the left wheel in the left ear, the right one in the right, so a car that
// weaves is heard weaving), plastic on a board, the joints of the road, a wall's rasp, air going by, the hum of an I that has wound up.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const WORDS = {
  // a light body against a board: hollow, lower and harder with the blow
  knock(s, { gain = 1, rate = 1, delay = 0 }) { s.noise({ seconds: 0.018, gain: 0.34 * gain, filter: 'bandpass', freq: 1700 * rate, q: 0.8, attack: 0.001, delay }); s.tone({ freq: 310 * rate, to: 150 * rate, seconds: 0.09, gain: 0.40 * gain, type: 'triangle', attack: 0.001, delay }); s.tone({ freq: 128 * rate, to: 74 * rate, seconds: 0.16, gain: 0.34 * gain, attack: 0.002, delay }); s.noise({ seconds: 0.07, gain: 0.12 * gain, filter: 'highpass', freq: 3600, delay: delay + 0.012 }); },
  // a joint in the road: the ball first, then the tyres
  joint(s, { gain = 1, rate = 1, delay = 0 }) { for (const [d, g] of [[0, 0.7], [0.05, 1]]) { s.noise({ seconds: 0.010, gain: 0.17 * g * gain, filter: 'bandpass', freq: 1250 * rate, q: 1.3, attack: 0.0008, delay: delay + d }); s.tone({ freq: 210 * rate, to: 130 * rate, seconds: 0.035, gain: 0.13 * g * gain, attack: 0.001, delay: delay + d }); } },
  // a wall gone by, or a car passed
  air(s, { gain = 1, rate = 1, delay = 0 }) { s.noise({ seconds: 0.26, gain: 0.17 * gain, filter: 'bandpass', freq: 900 * rate, q: 0.6, attack: 0.09, delay }); },
  relay(s, { gain = 1, delay = 0 }) { s.noise({ seconds: 0.006, gain: 0.20 * gain, freq: 4200, q: 1.4, attack: 0.0005, delay }); },
  lap(s, { gain = 1, delay = 0 }) { s.cue('bell', { gain: 0.9 * gain, delay }); },
  last(s, { gain = 1, delay = 0 }) { s.cue('go', { gain: 0.9 * gain, delay }); s.cue('go', { gain: 0.9 * gain, delay: delay + 0.2 }); },
};

export function makeSounds(audio) {
  audio.cues(WORDS);
  const wheel = (side) => audio.voice((context, out) => {
    const pan = context.createStereoPanner(), body = context.createBiquadFilter(), g = context.createGain(), low = context.createOscillator(), teeth = context.createOscillator(), tg = context.createGain(), rough = context.createOscillator(), rg = context.createGain();
    pan.pan.value = 0.62 * side; body.type = 'lowpass'; body.frequency.value = 900; body.Q.value = 0.8; g.gain.value = 0; low.type = 'sawtooth'; low.frequency.value = 60 + 1.5 * side; teeth.type = 'triangle'; teeth.frequency.value = 400; tg.gain.value = 0.30; rough.type = 'sine'; rough.frequency.value = 23; rg.gain.value = 0.10;
    low.connect(body); teeth.connect(tg).connect(body); body.connect(g).connect(pan).connect(out); rough.connect(rg).connect(g.gain); for (const one of [low, teeth, rough]) one.start();
    return { set({ speed = 0, told = 0 }) { const t = context.currentTime, v = clamp(speed / 3.2, 0, 1.3), work = clamp(Math.abs(told - speed) / 1.2); g.gain.setTargetAtTime(v > 0.01 || told > 0.1 ? 0.020 + 0.028 * v + 0.020 * work : 0, t, 0.03); rg.gain.setTargetAtTime(0.004 + 0.006 * work, t, 0.05); low.frequency.setTargetAtTime(58 + 118 * v + 1.5 * side, t, 0.025); teeth.frequency.setTargetAtTime(330 + 940 * v, t, 0.025); body.frequency.setTargetAtTime(560 + 1500 * v + 700 * work, t, 0.04); } };
  });
  const others = audio.voice((context, out) => { // the three rivals, one quiet note each, by how near they are
    const all = [-0.7, 0.55, 0.85].map((at, i) => { const pan = context.createStereoPanner(), g = context.createGain(), f = context.createBiquadFilter(), o = context.createOscillator(); pan.pan.value = at; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 620; o.type = 'sawtooth'; o.frequency.value = 70 + 7 * i; o.connect(f).connect(g).connect(pan).connect(out); o.start(); return { g, o, i }; });
    return { set({ cars = [] }) { const t = context.currentTime; for (const { g, o, i } of all) { const { gap = 9, speed = 0 } = cars[i] || {}; g.gain.setTargetAtTime(0.028 * clamp(speed) * Math.exp(-Math.abs(gap) / 0.9), t, 0.06); o.frequency.setTargetAtTime(66 + 40 * speed + 7 * i, t, 0.04); } } };
  });
  const hiss = (context, seconds = 2) => { const b = context.createBuffer(1, seconds * context.sampleRate, context.sampleRate), d = b.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; } const n = context.createBufferSource(); n.buffer = b; n.loop = true; return n; };
  const rasp = audio.voice((context, out) => { // leaning on a wall, and tyres that slide
    const n = hiss(context), f = context.createBiquadFilter(), g = context.createGain(), sq = context.createBiquadFilter(), sg = context.createGain(); f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.7; g.gain.value = 0; sq.type = 'bandpass'; sq.frequency.value = 1150; sq.Q.value = 5; sg.gain.value = 0; n.connect(f).connect(g).connect(out); n.connect(sq).connect(sg).connect(out); n.start();
    return { set({ wall = 0, slide = 0 }) { const t = context.currentTime; g.gain.setTargetAtTime(0.13 * clamp(wall), t, 0.02); sg.gain.setTargetAtTime(0.20 * clamp(slide), t, 0.03); sq.frequency.setTargetAtTime(1000 + 450 * clamp(slide), t, 0.05); } };
  });
  const wind = audio.voice((context, out) => { // the hum of an I that has wound up, and air at speed
    const o = context.createOscillator(), g = context.createGain(), n = hiss(context), f = context.createBiquadFilter(), ng = context.createGain(); o.type = 'sine'; o.frequency.value = 96; g.gain.value = 0; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.4; ng.gain.value = 0; o.connect(g).connect(out); n.connect(f).connect(ng).connect(out); o.start(); n.start();
    return { set({ wound = 0, speed = 0 }) { const t = context.currentTime, v = clamp((speed - 1.6) / 1.4); g.gain.setTargetAtTime(0.07 * clamp(wound - 0.35), t, 0.08); o.frequency.setTargetAtTime(84 + 60 * clamp(wound), t, 0.1); ng.gain.setTargetAtTime(0.055 * v * v, t, 0.08); f.frequency.setTargetAtTime(420 + 420 * v, t, 0.08); } };
  });
  const left = wheel(-1), right = wheel(1);
  // once a frame, from the state of the rules
  return { set(state) { const me = state.cars[0]; left.set({ speed: me.left, told: me.cutLeft }); right.set({ speed: me.right, told: me.cutRight }); others.set({ cars: state.cars.slice(1).map(({ gap, speed }) => ({ gap, speed })) }); rasp.set({ wall: me.wall ? Math.min(1, me.speed / 2) : 0, slide: clamp((me.slide - 0.25) * 1.3) }); wind.set({ wound: me.wound, speed: me.speed }); }, quiet() { left.set({}); right.set({}); others.set({}); rasp.set({}); wind.set({}); } };
}
