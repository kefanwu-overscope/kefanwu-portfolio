// Pool Sniper: what one hears of the table, in all four games. The hits are real ones, recorded at pool and billiard tables: balls meeting, the tip on the cue ball, a ball falling into a pocket
// (assets/play/20270202/pool-sound: one small file and a list of places, packed by tools/studio-play-20270119/pool-sound-pack.py; where they come from: pool.md, "The hits", and ATTRIBUTIONS.txt).
// Nothing waits for that file: until it is here, or when it never comes, hits worked out from what happens in a contact are heard instead (`made`), close to them for balls and tip, a good deal darker for the pocket. The cushion is always one
// of those, no clear recording of it was found. The launcher makes itself ready without a sound (the owner, 2026-12-29).
//   const sounds = makeSounds(audio);                                       its words: tip, ball, cushion, pocket, and brush and sunk for the ball that ends the rack
//   audio.cue('ball', { speed: 3.1, pan, far, delay })                       speed: how fast the two came together (m/s); without it `gain` says how hard. pan and far: left or right (-1 to 1), and how far away (m)
//   const { hit, inPocket } = sounds.table({ camera, pockets, step })        what a game answers to an event of the physics: hit('ball', event, { x, y }); sounds.tick() once a picture, after the events
//   sounds.room('theatre')                                                   snooker: smaller balls, and the walls of the theatre; 'hall' is the pool table's
//   await sounds.ready                                                       true: the recorded hits play; false: they never will (films and tests wait for it)
import { savesData } from './music.js';

const TAU = 2 * Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const FILES = new URL('../../assets/play/20270202/pool-sound/', import.meta.url);

// How each kind follows the speed. loud: at `full` m/s; power: the level goes with speed to this power (two balls: the push between them grows with the 6/5 power; less here, so that a phone still carries a
// soft touch, and so that in a full hit the balls are as loud as the cue was: in most of the recorded strokes they are 4 to 16 dB louder, but there the ear was not over the cue); bright: dB above `edge` Hz for ten times the speed (a harder contact is a shorter one, and so a brighter one); most: how many in a moment of 60 ms; send: how much of it the walls get;
// faint: below this speed (m/s) it goes faster towards nothing. A cushion and a pocket are a little louder than at a table, or the band would cover them on a phone, which carries nothing under some 400 Hz
export const KINDS = Object.freeze({
  ball: { loud: 0.78, full: 7, power: 0.74, edge: 3000, bright: 15, most: 16, send: 1, faint: 0.3 },
  tip: { loud: 0.46, full: 8.5, power: 0.54, edge: 1700, bright: 9, most: 2, send: 0.8 },
  cushion: { loud: 0.54, full: 6, power: 0.62, edge: 900, bright: 8, most: 5, send: 0.6, faint: 0.35 },
  pocket: { loud: 0.72, full: 4, power: 0.3, edge: 1500, bright: 5, most: 4, send: 0.7 },
  brush: { loud: 0.2, full: 1, power: 0.4, edge: 900, bright: 0, most: 1, send: 0.6 },
  sunk: { loud: 0.5, full: 1, power: 0.4, edge: 700, bright: 0, most: 1, send: 0.8 },
});
// One room for every hit. tail: seconds until it has died away (60 dB); dark: how soon its high end goes; level: how much of it; near: its first reflections. As much of it as the recordings have that were
// left as they were (30 ms after two balls met it is 17 dB, after 100 ms 23, after 160 ms 28 to 30 under the click itself): with less a hit stands there dry, as if held to the ear
export const ROOMS = { hall: { tail: 0.55, dark: 0.5, level: 0.0187, near: 0.114, seed: 11, size: 1 }, theatre: { tail: 0.85, dark: 0.34, level: 0.0144, near: 0.104, seed: 23, size: 57.15 / 52.5 } }; // (size: the recorded balls are pool balls; smaller ones touch for a shorter time, in proportion)

/* ---------- the hits, worked out ---------- */
// Two balls of resin press on each other for a quarter of a millisecond (Hertz: the force goes with the 3/2 power of the depth, the time with speed to the -1/5). Their own ringing lies far above hearing, so
// what is heard is that push, thrown out by two small bodies that are jerked apart: they radiate well only above c / (2 pi radius), about 2 kHz. Then the slate, the rails and the other balls throw it back within a few milliseconds.
function push(d, rate, at, long, from, gain, shape = 1.5) { // the force over `long` s, heard through a first-order high-pass at `from` Hz
  const keep = 1 / (1 + TAU * from / rate), n = Math.ceil(long * rate), o = Math.round(at * rate), end = Math.min(d.length - o, n + Math.round(rate * 1.2 / from)); let was = 0, y = 0;
  for (let i = 0; i < end; i++) { const f = i < n ? Math.sin(Math.PI * (i + 0.5) / n) ** shape : 0; y = keep * (y + f - was); was = f; d[o + i] += gain * y; }
}
function hiss(d, rate, R, { at = 0, long, gain, low = 0, high, rise = 0.0002 }) { // noise that dies away, between two edges (Hz)
  const a = 1 - Math.exp(-TAU * high / rate), b = 1 - Math.exp(-TAU * low / rate), o = Math.round(at * rate); let x = 0, y = 0, z = 0; for (let i = 0; o + i < d.length; i++) { const t = i / rate; if (t > 7 * long + rise) break; x += (R() * 2 - 1 - x) * a; y += (x - y) * a; z += (y - z) * b; d[o + i] += gain * (y - z) * Math.exp(-t / long) * Math.min(1, t / rise); }
}
function body(d, rate, R, at, gain, modes) { // short dull vibrations of wood and rubber: [Hz, how loud, how long]
  const o = Math.round(at * rate); for (const [freq, loud, long] of modes) { const w = TAU * freq * (0.96 + 0.08 * R()) / rate, tau = long * (0.85 + 0.3 * R()) * rate, g = gain * loud * (0.8 + 0.4 * R()); for (let i = 0; o + i < d.length && i < 7 * tau; i++) d[o + i] += g * Math.sin(w * i) * Math.exp(-i / tau) * Math.min(1, i / (0.0004 * rate)); }
}
const touch = (speed) => 0.00022 * (speed / 5) ** -0.2; // seconds two balls touch
function click(d, rate, R, at, speed, gain) {
  const long = touch(speed); push(d, rate, at, long, 2600, gain); for (let k = 0, t = 0.0004; k < 9; k++) { t += 0.0002 + 0.0011 * R(); push(d, rate, at + t, long * (1 + 0.4 * R()), 2400, gain * (R() < 0.5 ? -1 : 1) * (0.1 + 0.14 * R()) * Math.exp(-t / 0.0035)); }
  hiss(d, rate, R, { at: at + 0.0003, long: 0.0021, gain: 0.28 * gain, low: 1700, high: mix(2600, 3800, clamp((speed - 0.5) / 5, 0, 1)) }); hiss(d, rate, R, { at: at + 0.001, long: 0.012, gain: 0.03 * gain, low: 900, high: 3000 });
}
function soften(d, rate, high) { const a = 1 - Math.exp(-TAU * high / rate); let y = 0; for (let i = 0; i < d.length; i++) d[i] = y += (d[i] - y) * a; } // (air, cloth and the size of a ball take the very top off)
const MADE = {
  ball: { long: 0.046, speeds: [0.5, 0.6, 1.6, 1.9, 4.5, 5, 5.5], make(d, rate, R, speed) { click(d, rate, R, 0.0005, speed, 1); soften(d, rate, mix(4600, 3000, clamp((speed - 0.5) / 5, 0, 1))); } },
  // the leather gives for a millisecond and more: darker; then the shaft shivers, short and low, chalk scrapes, the cue ball is pressed into the cloth
  tip: { long: 0.165, top: 0.58, speeds: [0.9, 1.4, 2.6, 3.4, 4.6, 5.2], make(d, rate, R, speed) {
    const long = 0.0012 * (speed / 3) ** -0.15; push(d, rate, 0.0005, long, 900, 1, 1.3); body(d, rate, R, 0.0008, 0.5, [[118, 0.24, 0.020], [232, 0.3, 0.021], [395, 0.32, 0.017], [640, 0.62, 0.013], [930, 0.72, 0.009], [1390, 0.62, 0.006], [2080, 0.42, 0.004]]);
    hiss(d, rate, R, { at: 0.0006, long: 0.0026, gain: 1.15, low: 1500, high: 5200 }); hiss(d, rate, R, { at: 0.001, long: 0.017, gain: 0.3, low: 300, high: 2200, rise: 0.001 }); } },
  // rubber under cloth gives for five milliseconds and more, and the wooden rail behind it booms a little; the ball slaps the cloth first, and that is what a small loudspeaker can carry of it
  cushion: { long: 0.2, speeds: [0.5, 0.8, 1.6, 2.2, 3.6, 4.4], make(d, rate, R, speed) {
    push(d, rate, 0.0005, 0.0036 * (speed / 2) ** -0.1, 320, 0.6, 1.2); body(d, rate, R, 0.0012, 0.5, [[92, 0.1, 0.024], [151, 0.2, 0.020], [236, 0.5, 0.015], [352, 0.8, 0.011], [476, 0.95, 0.009], [640, 0.95, 0.007], [860, 0.7, 0.005], [1190, 0.42, 0.004]]);
    hiss(d, rate, R, { at: 0.0006, long: 0.006, gain: 1.9, low: 350, high: 1700, rise: 0.0008 }); hiss(d, rate, R, { at: 0.003, long: 0.026, gain: 0.16, low: 200, high: 900, rise: 0.004 }); } },
  // against the leather, a tenth of a second of falling, then onto what lies there
  pocket: { long: 0.47, top: 0.5, speeds: [1.4, 2, 2.6, 3.2], make(d, rate, R, speed) {
    push(d, rate, 0.0005, 0.0024, 300, 0.4, 1.2); body(d, rate, R, 0.001, 0.2, [[104, 0.4, 0.024], [168, 0.7, 0.018], [262, 0.9, 0.014], [430, 0.7, 0.009], [760, 0.4, 0.006]]); hiss(d, rate, R, { at: 0.0008, long: 0.011, gain: 0.6, low: 250, high: 2200, rise: 0.0015 });
    let at = 0.095 + 0.03 * R(), g = 0.9; for (let k = 0; k < 6; k++) { click(d, rate, R, at, 4, 1.9 * g); body(d, rate, R, at, 0.16 * g, [[210, 0.6, 0.012], [420, 0.8, 0.009], [890, 0.7, 0.006]]); at += 0.02 + 0.045 * R(); g *= 0.3 + 0.22 * R(); } } },
  brush: { long: 0.42, speeds: [1], make(d, rate, R) { hiss(d, rate, R, { long: 0.075, gain: 1.9, low: 70, high: 560, rise: 0.05 }); push(d, rate, 0.004, 0.006, 90, 0.35, 1.1); body(d, rate, R, 0.004, 0.3, [[96, 0.8, 0.03], [150, 0.7, 0.02], [240, 0.4, 0.012]]); } },
  sunk: { long: 0.62, speeds: [1], make(d, rate, R) { let g = 1; for (const at of [0.0005, 0.17, 0.29]) { push(d, rate, at, 0.008, 70, 0.5 * g, 1.1); body(d, rate, R, at + 0.001, 0.5 * g, [[62, 1, 0.055], [97, 0.8, 0.04], [148, 0.6, 0.024], [236, 0.3, 0.012]]); hiss(d, rate, R, { at, long: 0.02, gain: 0.7 * g, low: 60, high: 430, rise: 0.002 }); g *= 0.42; } } },
};
// One hit of a kind: one channel, as high as the recorded ones of its kind, going out softly at its end.   For tests too
export function made(kind, i, rate) {
  const { long, speeds, make, top: high = 0.8 } = MADE[kind], n = Math.round(long * rate), d = new Float32Array(n), speed = speeds[i]; make(d, rate, dice(977 * (i + 1) + kind.length * 31), speed); let top = 1e-9, low = 0; const cut = 1 - Math.exp(-TAU * 45 / rate);
  for (let i = 0; i < n; i++) { low += (d[i] - low) * cut; d[i] = (d[i] - low) * Math.min(1, (n - i) / (0.12 * n)); top = Math.max(top, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= high / top; return { data: d, speed };
}
// What the room gives back: a few first ones off the rails, the floor and the nearest wall, then a tail without any order that loses its high end first.   For tests too
export function walls(rate, { tail, dark, level, near, seed }) {
  const n = Math.round(rate * tail * 0.9), R = dice(seed), first = Array.from({ length: 9 }, (_, i) => [0.0021 + 0.0036 * i * (0.8 + 0.4 * R()), (R() < 0.4 ? -1 : 1) * near * Math.exp(-i / 4)]);
  return [0, 1].map((side) => { const d = new Float32Array(n), S = dice(seed + 100 * (side + 1)); let low = 0, less = 0; for (let i = 0; i < n; i++) { const t = i / rate, open = dark * Math.exp(-3 * t / tail) + 0.07; low += (S() * 2 - 1 - low) * open; less += (low - less) * 0.02; d[i] = (low - less) * level / Math.sqrt(open) * Math.exp(-6.9 * t / tail) * clamp((t - 0.004) / 0.012, 0, 1) * Math.min(1, (n - i) / (0.1 * n)); }
    for (const [t, g] of first) { const o = Math.round((t + (side ? 0.0003 : 0) * R()) * rate), wide = Math.max(2, Math.round(rate * 0.00009)); for (let k = -wide; k <= wide; k++) if (o + k >= 0 && o + k < n) d[o + k] += g * (1 + Math.cos(Math.PI * k / (wide + 1))) / (2 * wide); } return d; });
}

/* ---------- the recorded ones ---------- */
// The file as it comes out of the decoder, cut into its hits: { ball: [{ data, speed }], ... }. Decoders disagree about where an MP3 begins (by up to 50 ms), so the first hit is looked for and the rest follows it, each one laid
// on its own first wave. Only half a millisecond before that is kept: whatever the file's packing smeared further ahead is gone.
export function cutHits(list, data, rate) {
  const out = {}, ms = rate / 1000, onset = (from, to) => { from = Math.max(0, Math.round(from)); to = Math.min(data.length, Math.round(to)); let top = 0; for (let i = from; i < to; i++) top = Math.max(top, Math.abs(data[i])); if (top < 0.008) return -1; for (let i = from; i < to; i++) if (Math.abs(data[i]) > 0.1 * top) return i; return -1; };
  const [one] = list, begin = onset((one.at - 60) * ms, (one.at + 70) * ms); if (begin < 0) throw new Error('no hit where the list has one'); const off = begin - one.at * ms;
  for (const { kind, at, long, speed } of list) { const here = onset(at * ms + off - 2 * ms, at * ms + off + 6 * ms); if (here < 0) throw new Error('a hit is missing'); const from = here - Math.round(0.5 * ms), n = Math.min(Math.round((long + 0.5) * ms), data.length - from), d = new Float32Array(n), up = Math.max(1, Math.round(0.35 * ms)), down = 4 * ms; for (let i = 0; i < n; i++) d[i] = data[from + i] * Math.min(1, i / up, (n - i) / down); (out[kind] ??= []).push({ data: d, speed }); }
  return out;
}

export function makeSounds(audio, { load = (url, options) => fetch(url, options), saves = savesData, later = globalThis.setTimeout } = {}) {
  let place = 'hall', real = false, clock = 0, within = 0, tell; const ready = new Promise((go) => { tell = go; });
  const table = audio.voice((context, out) => {
    const rate = context.sampleRate, takes = {}, last = {}, crowd = {}, random = dice(4711), rooms = {}, room = context.createConvolver(); room.normalize = false; room.connect(out);
    const pack = ({ data, speed }) => { const b = context.createBuffer(1, data.length, rate); b.copyToChannel(data, 0); return { buffer: b, speed }; };
    const get = (kind) => takes[kind] ??= MADE[kind].speeds.map((_, i) => pack(made(kind, i, rate)));
    const enter = () => { if (!rooms[place]) { const w = walls(rate, ROOMS[place]), b = rooms[place] = context.createBuffer(2, w[0].length, rate); w.forEach((d, i) => b.copyToChannel(d, i)); } if (room.buffer !== rooms[place]) room.buffer = rooms[place]; }; enter();
    const fetchHits = async () => {
      if (saves()) return false; const [list, file] = await Promise.all(['pool-hits.json', 'pool-hits.mp3'].map(async (name) => { const answer = await load(new URL(name, FILES), { priority: 'low' }); if (!answer.ok) throw new Error(`${answer.status}`); return name.endsWith('n') ? answer.json() : answer.arrayBuffer(); }));
      const sound = await context.decodeAudioData(file); for (const [kind, hits] of Object.entries(cutHits(list.takes, sound.getChannelData(0), sound.sampleRate))) takes[kind] = hits.map(pack); return true;
    };
    fetchHits().catch(() => false).then((well) => { real = well; tell(well); if (later) { const names = Object.keys(MADE).filter((kind) => !takes[kind]), next = () => { const name = names.shift(); if (!name || context.state === 'closed') return; get(name); later(next, 60); }; later(next, 200); } }); // (what is still to be worked out is done one after another behind the game)
    // Which take: the nearer to the speed the likelier, never the one that sounded last, seldom the one before it
    const choose = (list, kind, speed, not) => { const was = last[kind] ??= [], w = list.map((one, i) => (i === not || (i === was[0] && list.length > 1) ? 0 : (i === was[1] ? 0.35 : 1) * (0.002 + Math.exp(-((Math.log10(speed / one.speed) / 0.32) ** 2))))); let at = random() * w.reduce((a, b) => a + b, 0), k = w.length - 1; for (let i = 0; i < w.length; i++) if (w[i] && (at -= w[i]) <= 0) { k = i; break; } if (!w[k]) k = Math.max(0, w.findIndex((v) => v > 0)); return k; };
    function hit(kind, { speed, gain = 1, rate: faster = 1, delay = 0, pan = 0, far = 1.5, dull = 0 }) {
      const k = KINDS[kind]; if (speed === undefined) { speed = k.full * Math.max(1e-4, gain) ** (1 / k.power); gain = 1; } speed = Math.max(0.02, speed);
      let t = context.currentTime + delay; const level = k.loud * gain * Math.min(1.12, speed / k.full) ** k.power * Math.min(1, speed / (k.faint || speed)) ** 0.5 * clamp((1.5 / Math.max(0.3, far)) ** 0.3, 0.62, 1.12), near = crowd[kind] = (crowd[kind] || []).filter((one) => one.t > t - 0.06 && one.t < t + 0.06);
      // a pack of balls touches all at once, as far as the game's step can tell: the push really runs through it from ball to ball. And what is lost behind louder ones is not played at all
      if (kind === 'ball' && near.length) { const latest = near.at(-1).t; if (t - latest < 0.0002 && t > latest - 0.03) t = latest + 0.0002 + 0.0007 * random(); } if (near.length >= k.most || near.some((one) => Math.abs(one.t - t) < 0.008 && one.level > 25 * level)) return null; near.push({ t, level });
      const list = get(kind), i = choose(list, kind, speed), two = kind === 'ball' && near.length < 4 && list.length > 3 ? choose(list, kind, speed, i) : -1, share = two < 0 ? 0 : 0.15 + 0.4 * random(); (last[kind] ??= []).unshift(i); last[kind].length = Math.min(2, last[kind].length);
      const size = kind === 'ball' ? ROOMS[place].size : kind === 'tip' ? Math.sqrt(ROOMS[place].size) : 1, nodes = [], shelf = context.createBiquadFilter(), volume = context.createGain(), send = context.createGain(); let end = shelf;
      shelf.type = 'highshelf'; shelf.frequency.value = k.edge; shelf.gain.value = clamp(k.bright * Math.log10(speed / mix(list[i].speed, two < 0 ? 1 : list[two].speed, share / (1 + share))), -16, 6) - 1.2 * clamp(far - 1.5, 0, 4); volume.gain.value = level * (0.93 + 0.14 * random()) / Math.sqrt(1 + share * share); send.gain.value = k.send;
      if (dull) { const cover = context.createBiquadFilter(); cover.type = 'lowpass'; cover.frequency.value = dull; cover.Q.value = 0; shelf.connect(cover); end = cover; nodes.push(cover); }
      const say = (one, much) => { const source = context.createBufferSource(), part = context.createGain(); source.buffer = one.buffer; source.playbackRate.value = faster * size * (0.965 + 0.07 * random()); part.gain.value = much; source.connect(part).connect(shelf); source.start(t); nodes.push(source, part); return source; };
      const main = say(list[i], 1); if (two >= 0) say(list[two], share); end.connect(volume); volume.connect(send).connect(room); let side = out; if (pan && context.createStereoPanner) { side = context.createStereoPanner(); side.pan.value = clamp(pan, -1, 1) * 0.55; side.connect(out); nodes.push(side); } volume.connect(side);
      main.onended = () => { for (const node of [...nodes, shelf, volume, send]) node.disconnect(); }; return { kind, take: i, with: two, speed, level, t };
    }
    return { set: enter, hit, get, get crowd() { return crowd; } };
  });
  const told = []; const strike = (kind) => { const word = (sound, options) => { const one = table.made?.hit(kind, options); if (one) { told.push(one); if (told.length > 400) told.shift(); } }; word.gap = 0; return word; };
  const words = Object.fromEntries(['tip', 'ball', 'cushion', 'pocket', 'brush'].map((kind) => [kind, strike(kind)])), deep = strike('sunk'), soft = strike('pocket');
  audio.cues({ ...words, sunk: Object.assign((sound, options) => { deep(sound, options); soft(sound, { ...options, speed: 0.7, dull: 700 }); }, { gap: 0 }) }); // (the ball that ends the rack falls slowly: first it brushes over the leather lip, then it lands in the bag, deep, and knocks against its frame twice more)
  const roll = audio.voice((context, out) => { // the cloth: a soft hush, higher and louder with speed
    const n = context.createBufferSource(), length = 2 * context.sampleRate, b = context.createBuffer(1, length, context.sampleRate), d = b.getChannelData(0); let low = 0; for (let i = 0; i < length; i++) { low += (Math.random() * 2 - 1 - low) * 0.22; d[i] = low * 1.7 * Math.min(1, i / 2000, (length - i) / 2000); }
    const f = context.createBiquadFilter(), g = context.createGain(); f.type = 'lowpass'; g.gain.value = 0; n.buffer = b; n.loop = true; n.connect(f).connect(g).connect(out); n.start();
    return { set({ speed = 0 }) { const t = context.currentTime; g.gain.setTargetAtTime(clamp(speed * 0.017, 0, 0.06), t, 0.05); f.frequency.setTargetAtTime(240 + 260 * clamp(speed, 0, 5), t, 0.05); } };
  });
  // where on the table (m) a hit is, as the picture shows it: left or right of its middle (-1 to 1) and how far from the eye (m)
  const at = (camera, { x, y }) => { const e = camera.matrixWorldInverse.elements, X = e[0] * x - e[8] * y + e[12], Y = e[1] * x - e[9] * y + e[13], Z = e[2] * x - e[10] * y + e[14]; return { pan: +clamp(1.4 * X / Math.max(0.3, Math.hypot(X, Z)), -1, 1).toFixed(3), far: +Math.hypot(X, Y, Z).toFixed(2) }; };
  // when, within the picture that is being made, something happened (s): an event knows its place within a step of the game, and a picture holds one step or more. So a rattle is a rattle and not one knock
  const due = (e, step) => { if (e.at !== undefined) { if (e.at < within - 1e-9) clock = Math.min(0.1, clock + step); within = e.at; } return +(clock + within).toFixed(5); };
  return {
    roll, ready, get real() { return real; }, get told() { return told; },
    room(name) { if (name === place) return; place = name; table.set({}); }, tick() { clock = within = 0; },
    table({ camera, pockets, step }) {
      const hit = (sound, e, on, more) => ({ sound, speed: e.speed, delay: due(e, step), ...(on && at(camera, on)), ...more });
      // (into an empty pocket a ball falls on leather, else on the balls that lie there)
      return { hit, inPocket: (now, e) => hit('pocket', { ...e, speed: Math.max(0.6, e.speed) }, pockets[e.pocket], { dull: now.balls.some((b) => b.id !== e.ball && b.pocket === e.pocket && (b.mode === 5 || b.mode === 6)) ? 0 : 2600 }) };
    },
  };
}
