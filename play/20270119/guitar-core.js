// The rules of the two guitars: what fingers, keys and buttons do to six strings. No THREE, no DOM, no sound: act() and step() say what
// happens as a list of sound events, and the view hands that list to guitar-voice.js. The state is plain data. Numbers without another
// note were chosen for play.
//
// An input is what the visitor does, already found on the neck by locate() of guitar-map.js:
//   { t: 'down', id, at, v?, now? } { t: 'move', id, at, now? } { t: 'up', id }   one finger or the mouse; at = locate(...)
//     On the neck: held it sounds, along the string it slides, a little aside it bends, across the strings it sounds each at the fret below it.
//   { t: 'chord', name, strum? } a chord shape, or null for open strings     { t: 'strum', up?, v? }     { t: 'pluck', string, v? }
//   { t: 'hush' } a hand on all strings     { t: 'control', pickup?, volume?, tone? }     { t: 'look', first } the first fret of a close view
//   { t: 'cursor', string?, fret? } steps, for the keyboard     { t: 'press' } { t: 'lift' } { t: 'bend', c }  the keyboard's one finger
//   { t: 'exercise', mode } 'guided' waits for each note, 'timed' goes on at a steady beat, null ends it
// act(state, input) does it at once and returns the sounds (for pointer events: no waiting for the next frame).
// What deserves a reaction on the screen (a note in time, a wrong one, the end) collects in state.moments; moments(state) hands it over.
// step(state, { events }) moves the time on by STEP and adds its sounds to state.out; take(state) hands them over, once a frame.
import { STRINGS, FRETS, MIDI, REST, PICK_END, share, leftFret } from './guitar-map.js';

export const STEP = 1 / 120;
// Open chord shapes from the thick string to the thin one, as every beginner's book has them; -1: the string is not played.
export const CHORDS = Object.freeze({ E: [0, 2, 2, 1, 0, 0], A: [-1, 0, 2, 2, 2, 0], D: [-1, -1, 0, 2, 3, 2], G: [3, 2, 0, 0, 0, 3], C: [-1, 3, 2, 0, 1, 0], Em: [0, 2, 2, 0, 0, 0], Am: [-1, 0, 2, 2, 1, 0] });
export const TAP = 0.72; // how hard a string is plucked by a tap, a key or a button
export const REACH = 0.9, SLACK = 0.18; // a bend: pushing the string this far aside (in gaps between strings) raises it one semitone; less than SLACK is a finger's own unrest
export const SWEEP = 4, SLIP = 1.25; // drawn across faster than this (gaps a second) a finger strums and bends nothing; slower, the string slips out from under it this far aside
export const RINGS = 0.45; // seconds that even the shortest tap lets a note ring before the lifted finger stops it
export const LIFT = 0.3, HAND = 0.12; // dying times (to a thousandth) under a lifted finger and under a hand
export const SPREAD = 0.016; // seconds from string to string in a strum by button or key
export const AGAIN = 0.4; // how far a pick must leave a string before it can meet it again, in gaps
const LOW = [13, 12, 11, 9, 8, 7]; // the open strings' dying times, as in guitar-dsp.js (a test holds them together): only for drawing the swing
const DEAD = 0.02; // below this share a string counts as silent

// The exercise: a pentatonic scale in the first position, up and down again. Our own row of notes, not a piece of music.
export const ROW = Object.freeze([[0, 3], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [4, 0], [3, 2], [3, 0], [2, 2], [2, 0], [1, 2], [0, 3]].map(Object.freeze));
export const BEAT = 0.62, WINDOW = 0.2; // seconds between two notes of the timed row; how early or late still counts as in time
export const ENOUGH = 0.75; // the share of notes in time that makes the timed row a success
// Points: up to 100 a note, 1600 in all. Timed: 100 within CLOSE seconds of the beat, falling to 40 at the edge of the window, 20 for a right note
// outside it. Guided: 100 when the next note comes within QUICK seconds, falling to 20 at SLOW. A wrong note takes 10 away, never below nothing.
export const CLOSE = 0.035, QUICK = 0.45, SLOW = 3, WRONG = 10;
const falls = (x, from, to, high, low) => Math.round(high + (low - high) * clamp((x - from) / (to - from), 0, 1));

export const midi = (string, fret) => MIDI[string] + fret;
export const noteName = (string, fret) => { const m = midi(string, fret); return ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][m % 12] + (Math.floor(m / 12) - 1); };

export function create({ seed = 1, options = {} } = {}) {
  const state = { play: 'guitar', guitar: options.guitar || 'telecaster', time: 0, seed: seed >>> 0 || 1, chord: null, first: 0, touched: false,
    controls: { pickup: 0, volume: 1, tone: 1 }, cursor: { string: 0, fret: 3 }, fingers: {},
    strings: Array.from({ length: STRINGS }, () => ({ fret: 0, bend: 0, ring: 0, since: -1, pluck: REST, hush: -1, dies: 0 })), exercise: null, out: [], moments: [] };
  if (options.exercise) begin(state, options.exercise);
  return state;
}
const random = (state) => { let x = state.seed; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; state.seed = x >>> 0; return state.seed / 4294967296; };
const wobble = (state, by) => 1 + by * (2 * random(state) - 1), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---- which fret stops a string: the finger nearest the bridge, else the chord, else none ----
const holding = (state, string, but = null) => Object.entries(state.fingers).filter(([id, f]) => id !== String(but) && f.kind === 'fret' && f.string === string).map(([, f]) => f);
const base = (state, string) => (state.chord ? Math.max(0, CHORDS[state.chord][string]) : 0);
export const heldFret = (state, string) => { const f = holding(state, string); return f.length ? Math.max(...f.map((x) => x.fret)) : base(state, string); };
const lasts = (string, fret) => LOW[string] * share(fret) ** 0.7 / (fret ? 1.35 : 1);

function sound(state, out, string, fret, v, p, d = 0) { // a pluck
  const s = state.strings[string]; Object.assign(s, { fret, bend: 0, ring: v, since: state.time, pluck: p, hush: -1, dies: lasts(string, fret) }); state.touched = true;
  out.push({ t: 'pluck', s: string, f: fret, v: round(v), p: round(p), ...(d ? { d: round(d) } : {}) }); judge(state, string, fret);
}
const round = (x) => Math.round(x * 1e4) / 1e4;
function change(state, out, string, fret, how, v = 0.7) { const s = state.strings[string]; s.fret = fret; s.dies = lasts(string, fret); s.hush = -1; out.push({ t: 'fret', s: string, f: fret, how, v: round(v) }); if (how === 'hammer') { s.ring = Math.min(1, Math.max(s.ring, 0.45 * v)); judge(state, string, fret); } }
const quiet = (state, out, string, q) => { const s = state.strings[string]; if (s.ring > 0) { s.dies = Math.min(s.dies, q); out.push({ t: 'damp', s: string, q }); } s.hush = -1; };

function down(state, out, { id, at, v = TAP, now = state.time }) {
  const string = at.string, s = state.strings[string];
  if (at.zone === 'off') { if (at.u < PICK_END && at.u > -0.03) state.fingers[id] = { kind: 'pick', across: at.across, left: -1, now }; return; } // from beside the strings: the start of a strum
  if (at.zone === 'pick') { // the right hand: the string where the finger falls, with whatever the left hand holds
    state.fingers[id] = { kind: 'pick', across: at.across, left: string, now }; sound(state, out, string, heldFret(state, string), v, at.pluck); return;
  }
  const others = holding(state, string, id), top = others.length ? Math.max(...others.map((f) => f.fret)) : -1, fret = at.zone === 'open' ? 0 : at.fret, live = s.ring > DEAD && s.hush < 0;
  state.fingers[id] = { kind: 'fret', string, fret, from: at.across, last: at.across, swift: false, now };
  if (top >= 0 && live) { if (fret > top) change(state, out, string, fret, 'hammer', v); return; } // a second finger on a ringing string: hammered on, or hidden behind the first
  sound(state, out, string, Math.max(fret, top, fret ? 0 : base(state, string)), v, REST * wobble(state, 0.06)); // (over the nut: the string with what the chord holds on it)
}
function move(state, out, { id, at, now = state.time }) {
  const f = state.fingers[id]; if (!f) return;
  if (f.kind === 'pick') {
    const from = f.across, to = clamp(at.across, -1.5, STRINGS + 0.5), dt = clamp(now - f.now, 0.002, 0.05), way = Math.sign(to - from); if (!way) return;
    const met = Array.from({ length: STRINGS }, (unused, k) => k).filter((k) => (way > 0 ? from < k && to >= k : from > k && to <= k) && k !== f.left); if (way < 0) met.reverse(); // (not the string it was laid on or just left)
    const v = clamp(0.38 + 0.011 * Math.abs(to - from) / dt, 0.38, 1), p = at.u < PICK_END ? clamp(at.pluck, 0.012, PICK_END) : REST;
    if (met.length) f.left = met.at(-1); if (f.left >= 0 && Math.abs(to - f.left) > AGAIN) f.left = -1;
    for (const k of met) { if (state.chord && CHORDS[state.chord][k] < 0 && !holding(state, k).length) continue; sound(state, out, k, heldFret(state, k), v * wobble(state, 0.05), p, dt * Math.abs(k - from) / Math.abs(to - from)); }
    f.across = to; f.now = now; return;
  }
  // across the strings: a finger that is quickly drawn over them sounds each one at the fret it is on (a strum on the neck, or over the nut); slowly, it pushes its
  // own string aside until that slips out from under it (SLIP)
  const dt = now - f.now, speed = dt > 0 ? Math.abs(at.across - f.last) / Math.max(dt, 0.004) : 0, off = Math.abs(at.across - f.string); if (dt > 0) { f.swift = speed > SWEEP; f.now = now; } f.last = at.across;
  if (off > (f.swift || f.fret === 0 ? 0.5 : SLIP)) { sweep(state, out, id, f, at, speed); if (state.fingers[id]?.string !== undefined) return; }
  const s = state.strings[f.string], rules = heldFret(state, f.string) === f.fret, fret = at.zone === 'open' ? Math.min(f.fret, 1) : clamp(at.zone === 'pick' || at.u < PICK_END ? FRETS : at.fret || f.fret, f.fret === 0 ? 0 : 1, FRETS);
  if (f.fret === 0) return; // (a finger that touched the open string over the nut holds nothing)
  if (fret !== f.fret && (Math.abs(fret - f.fret) > 1 || leftFret(at.u, f.fret))) { f.fret = fret; const on = heldFret(state, f.string); if (on !== s.fret && s.ring > DEAD) change(state, out, f.string, on, 'slide'); else s.fret = on; }
  if (!rules || f.swift) return;
  const c = round(clamp((Math.abs(at.across - f.from) - SLACK) / (REACH - SLACK), 0, 1)), side = Math.sign(at.across - f.from) || 1; if (c !== Math.abs(s.bend)) { s.bend = c * side; out.push({ t: 'bend', s: f.string, c }); }
}
// One finger drawn over several strings on the neck: it leaves each string as a lifted finger does and plucks the next.
function sweep(state, out, id, f, at, speed) {
  const to = clamp(Math.round(at.across), 0, STRINGS - 1), way = Math.sign(to - f.string); if (!way) return;
  const fret = f.fret === 0 ? 0 : at.zone === 'neck' ? at.fret : f.fret, v = speed ? clamp(0.4 + 0.012 * speed, 0.4, 0.95) : TAP, many = Math.abs(to - f.string), each = speed ? clamp(1 / speed, 0.002, 0.04) : 0; let n = 0;
  for (let k = f.string; k !== to;) {
    const left = state.strings[k], rest = holding(state, k, id); if (f.fret > 0 && !rest.length) left.hush = Math.max(state.time, left.since + RINGS);
    k += way; f.string = k; f.fret = fret; f.from = k; const top = holding(state, k, id).reduce((a, x) => Math.max(a, x.fret), fret);
    sound(state, out, k, fret || top ? top : base(state, k), v * wobble(state, 0.05), REST * wobble(state, 0.05), many > 1 ? each * n : 0); n++;
  }
}
function up(state, out, { id }) {
  const f = state.fingers[id]; if (!f) return; delete state.fingers[id]; if (f.kind !== 'fret') return;
  const s = state.strings[f.string], rest = holding(state, f.string);
  if (rest.length) { const on = Math.max(...rest.map((x) => x.fret)); if (on < s.fret && s.ring > DEAD) change(state, out, f.string, on, 'pull', 0.7); if (s.bend) { s.bend = 0; out.push({ t: 'bend', s: f.string, c: 0 }); } return; }
  if (f.fret === 0) return; // an open string rings on: there was no finger on it
  s.hush = Math.max(state.time, s.since + RINGS);
}
function strum(state, out, { up: rising = false, v = TAP }) {
  const shape = state.chord ? CHORDS[state.chord] : null, play = Array.from({ length: STRINGS }, (unused, k) => k).filter((k) => !shape || shape[k] >= 0 || holding(state, k).length); let i = 0;
  if (shape) for (let k = 0; k < STRINGS; k++) if (!play.includes(k)) quiet(state, out, k, HAND);
  if (rising) play.reverse();
  for (const k of play) { sound(state, out, k, heldFret(state, k), clamp(v * (rising ? 0.92 - 0.05 * i : 1) * wobble(state, 0.06), 0.1, 1), REST * wobble(state, 0.05), i * SPREAD * (1.5 - 0.7 * v)); i++; }
}

// ---- the exercise ----
function begin(state, mode) { state.exercise = mode === 'guided' || mode === 'timed' ? { mode, next: 0, right: 0, inTime: 0, wrong: 0, score: 0, streak: 0, most: 0, marks: ROW.map(() => 0), begun: -1, ended: -1, lastWrong: -9 } : null; }
function moment(state, what) { state.moments.push({ at: round(state.time), ...what }); if (state.moments.length > 120) state.moments.splice(0, 60); }
function right(state, i, points, how) { const x = state.exercise; x.right++; x.score += points; x.streak = how === 'late' ? 0 : x.streak + 1; x.most = Math.max(x.most, x.streak); moment(state, { t: 'right', note: i, string: ROW[i][0], fret: ROW[i][1], how, points, streak: x.streak }); }
function wrong(state, string, fret) { const x = state.exercise; x.wrong++; x.streak = 0; x.score = Math.max(0, x.score - WRONG); moment(state, { t: 'wrong', string, fret }); }
function finish(state) { state.exercise.ended = state.time; const r = result(state); moment(state, { t: 'end', ok: r.ok, score: r.score }); }
function judge(state, string, fret) {
  const x = state.exercise; if (!x || x.ended >= 0) return; const same = (i) => i < ROW.length && midi(...ROW[i]) === midi(string, fret), t = state.time; // (the same pitch elsewhere on the neck is right too)
  if (x.mode === 'guided') {
    if (same(x.next)) {
      const took = x.begun < 0 ? 0 : t - x.last; if (x.begun < 0) x.begun = t; x.last = t; x.marks[x.next] = 1; x.next++; right(state, x.next - 1, falls(took, QUICK, SLOW, 100, 20), 'good'); if (x.next === ROW.length) finish(state);
    } else if (t - x.lastWrong > 0.25) { x.lastWrong = t; wrong(state, string, fret); }
    return;
  }
  if (x.begun < 0) { if (same(0)) { x.begun = t; x.marks[0] = 2; x.inTime = 1; x.next = 1; right(state, 0, 100, 'close'); } return; } // the first note starts the beat
  const near = Math.round((t - x.begun) / BEAT), i = [near, near - 1, near + 1].find((k) => k > 0 && k < ROW.length && !x.marks[k] && same(k)); if (i === undefined) { if (!same(near)) wrong(state, string, fret); return; }
  const off = Math.abs(t - x.begun - i * BEAT); if (off > BEAT / 2 + 0.05) return; x.next = Math.max(x.next, i + 1); x.marks[i] = off <= WINDOW ? 2 : 1; if (off <= WINDOW) x.inTime++;
  right(state, i, off <= WINDOW ? falls(off, CLOSE, WINDOW, 100, 40) : 20, off <= CLOSE ? 'close' : off <= WINDOW ? 'good' : 'late');
}
// The notes to light: the one to play now, brightest, and the next, fainter. `due` runs from 0 (a beat ahead) to 1 (now); the guided row has it at 1.
export function lights(state) {
  const x = state.exercise; if (!x || x.ended >= 0) return [];
  return [x.next, x.next + 1].filter((i) => i < ROW.length).map((i, k) => ({ string: ROW[i][0], fret: ROW[i][1], bright: k ? 0.35 : 1, due: x.mode === 'timed' && x.begun >= 0 ? clamp(1 - (x.begun + i * BEAT - state.time) / BEAT, 0, 1) : k ? 0 : 1 }));
}

export function act(state, input) {
  const out = [];
  switch (input.t) {
    case 'down': down(state, out, input); break;
    case 'move': move(state, out, input); break;
    case 'up': case 'cancel': up(state, out, input); break;
    case 'chord': {
      const was = state.chord; state.chord = CHORDS[input.name] ? input.name : null;
      if (was !== state.chord) for (let k = 0; k < STRINGS; k++) if (state.strings[k].ring > DEAD && !holding(state, k).length && state.strings[k].fret !== base(state, k)) quiet(state, out, k, HAND);
      if (state.chord && input.strum !== false) strum(state, out, { v: input.v });
      break;
    }
    case 'strum': strum(state, out, input); break;
    case 'pluck': if (state.strings[input.string]) sound(state, out, input.string, heldFret(state, input.string), input.v ?? TAP, REST * wobble(state, 0.06)); break;
    case 'hush': for (const s of state.strings) { s.hush = -1; s.dies = Math.min(s.dies, HAND); } out.push({ t: 'damp', s: -1, q: HAND }); break;
    case 'control': { const c = state.controls; if (Number.isFinite(input.pickup)) c.pickup = clamp(Math.round(input.pickup), 0, 2); for (const k of ['volume', 'tone']) if (Number.isFinite(input[k])) c[k] = clamp(input[k], 0, 1); out.push({ t: 'control', ...c }); break; }
    case 'look': state.first = clamp(Math.round(input.first), 0, FRETS - 4); break;
    case 'cursor': {
      const c = state.cursor, finger = state.fingers.key; if (input.string && !finger) c.string = clamp(c.string + input.string, 0, STRINGS - 1); if (input.fret) c.fret = clamp(c.fret + input.fret, finger && finger.fret > 0 ? 1 : 0, FRETS);
      if (finger && finger.fret > 0 && input.fret) move(state, out, { id: 'key', at: { zone: 'neck', string: c.string, across: finger.from, fret: c.fret, u: share(c.fret) } }); // a held key slides
      break;
    }
    case 'press': if (!state.fingers.key) { const c = state.cursor; down(state, out, { id: 'key', v: input.v, at: { zone: c.fret ? 'neck' : 'open', string: c.string, across: c.string, fret: c.fret, u: share(c.fret) } }); } break;
    case 'lift': up(state, out, { id: 'key' }); break;
    case 'bend': { const f = state.fingers.key; if (f && f.fret) move(state, out, { id: 'key', at: { zone: 'neck', string: f.string, across: f.from + (input.c ? SLACK + (REACH - SLACK) * clamp(input.c, 0, 1) : 0), fret: f.fret, u: share(f.fret) } }); break; }
    case 'exercise': begin(state, input.mode); break;
    default:
  }
  return out;
}

export function step(state, input) {
  state.time += STEP; if (state.out.length > 240) state.out.splice(0, 120); // (nobody listens: a test, or no sound)
  for (const e of input?.events || []) state.out.push(...act(state, e));
  state.strings.forEach((s, k) => {
    if (s.hush >= 0 && state.time >= s.hush) { quiet(state, state.out, k, LIFT); s.bend = 0; }
    if (s.ring > 0) { s.ring *= 10 ** (-3 * STEP / Math.max(0.05, s.dies)); if (s.ring < 1e-3) { s.ring = 0; if (!holding(state, k).length) s.fret = base(state, k); } }
  });
  const x = state.exercise; if (x && x.mode === 'timed' && x.begun >= 0 && x.ended < 0) { while (x.next < ROW.length && state.time > x.begun + x.next * BEAT + WINDOW) { if (!x.marks[x.next]) { x.streak = 0; moment(state, { t: 'missed', note: x.next, string: ROW[x.next][0], fret: ROW[x.next][1] }); } x.next++; } if (x.next >= ROW.length && state.time > x.begun + (ROW.length - 1) * BEAT + BEAT / 2) finish(state); }
}
// The sounds since the last time, however many steps that was.
export const take = (state) => state.out.splice(0);
export const moments = (state) => state.moments.splice(0);
// Free playing has no end and no result. The exercise ends with its last note.
export function result(state) {
  const x = state.exercise; if (!x || x.ended < 0) return null;
  return x.mode === 'guided' ? { ok: true, score: x.score, mode: x.mode, right: x.right, of: ROW.length, wrong: x.wrong, streak: x.most, seconds: round(x.ended - x.begun) } : { ok: x.inTime >= Math.ceil(ENOUGH * ROW.length), score: x.score, mode: x.mode, right: x.right, inTime: x.inTime, of: ROW.length, wrong: x.wrong, streak: x.most, seconds: round(x.ended - x.begun) };
}

// Keys, by KeyboardEvent.key or .code. Returns the input for a key, or null for a key that is not the guitar's (Escape, Tab and the rest belong to the page).
export const KEYS = Object.freeze({ 'Arrow Left / Right': 'move the finger along the neck, away from and toward the body', 'Arrow Up / Down': 'move it to the next string', Enter: 'press and pluck there; hold it and move to slide', 'E A D G C, Shift E, Shift A': 'chords (with Shift: minor)', O: 'open strings', Space: 'strum down, with Shift up', B: 'hold to bend the pressed string', M: 'hand on the strings' });
export function key(name, { shift = false, up: released = false, repeat = false } = {}) {
  const code = /^(?:Key([A-Z])|(?:Digit|Numpad)(\d))$/.exec(name), k = code ? code[1] || code[2] : name === 'Space' ? ' ' : name === 'NumpadEnter' ? 'Enter' : name.length === 1 ? name.toUpperCase() : name;
  if (released) return k === 'Enter' ? { t: 'lift' } : k === 'B' ? { t: 'bend', c: 0 } : null;
  if (k === 'ArrowLeft') return { t: 'cursor', fret: 1 }; if (k === 'ArrowRight') return { t: 'cursor', fret: -1 }; // (the head is on the right, as the guitar faces the visitor)
  if (k === 'ArrowUp') return { t: 'cursor', string: -1 }; if (k === 'ArrowDown') return { t: 'cursor', string: 1 };
  if (repeat) return null;
  if (k === 'Enter') return { t: 'press' }; if (k === ' ') return { t: 'strum', up: shift }; if (k === 'B') return { t: 'bend', c: 1 }; if (k === 'M') return { t: 'hush' }; if (k === 'O') return { t: 'chord', name: null };
  const chord = shift && (k === 'E' || k === 'A') ? `${k}m` : k; return CHORDS[chord] ? { t: 'chord', name: chord } : null;
}

// Plays by itself, for tests and films: the exercise as well as `skill` (0 to 1) allows, or, without one, slow chords and single notes.
export function bot(skill = 1) {
  let wait = 0.4, seed = 12345, held = null, n = 0, last = -1, timed = null; const chance = () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 8) / 16777216; };
  const at = ([string, fret]) => ({ zone: fret ? 'neck' : 'open', string, across: string, fret, u: fret ? share(fret) * 1.01 : 1.02, pluck: REST }), press = (place) => { const events = held ? [{ t: 'up', id: held }] : []; held = `bot${n++}`; events.push({ t: 'down', id: held, at: at(place) }); return { events }; };
  return (state) => {
    const x = state.exercise;
    if (x?.mode === 'timed' && x.ended < 0) {
      if (x.begun < 0) { wait -= STEP; if (wait > 0) return {}; last = 0; wait = 9; return press(ROW[0]); }
      const i = last + 1; if (i >= ROW.length) return {}; timed ??= (chance() * 2 - 1) * (1 - skill) * 0.55; if (state.time + STEP < x.begun + i * BEAT + timed) return {};
      timed = null; last = i; return press(chance() < (1 - skill) * 0.3 ? [ROW[i][0], ROW[i][1] + 1] : ROW[i]);
    }
    wait -= STEP; if (wait > 0) return {};
    if (x && x.ended < 0) { wait = 0.22 + (1 - skill) * (0.4 + 0.6 * chance()); const place = ROW[x.next]; return press(chance() < (1 - skill) * 0.4 ? [place[0], place[1] + 1] : place); }
    if (x) return {}; const names = Object.keys(CHORDS); wait = 1.1; const k = n++; return k % 3 < 2 ? { events: [{ t: 'chord', name: names[Math.floor(chance() * names.length)] }] } : { events: [{ t: 'strum', up: true, v: 0.5 }] };
  };
}
