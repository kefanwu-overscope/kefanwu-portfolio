import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../../play/20270204/guitar-core.js';
import * as M from '../../play/20270204/guitar-map.js';
import { STRING, FINGER_LOSS, DAMP } from '../../play/20270204/guitar-dsp.js';
import * as A from '../studio-play-20270119/guitar-analyse.mjs';

const g = M.guitar('telecaster'), at = (string, fret, aside = 0, u = null) => { const v = u ?? (fret ? M.fingerU(fret) : 1.02), p = M.stringPoint(g, string, v); p[2] += aside * M.gapAt(g, v); return M.locate(g, p); };
const run = (state, seconds, brain = () => ({})) => { const out = []; for (let i = 0; i < Math.round(seconds / C.STEP); i++) { C.step(state, brain(state)); out.push(...C.take(state).map((e) => ({ ...e, at: state.time }))); } return out; };
const kinds = (list) => list.map((e) => e.t + (e.how ? `:${e.how}` : ''));

test('one touch on any fret of any string sounds that note at once', () => {
  const state = C.create(); let n = 0;
  for (let s = 0; s < 6; s++) for (let f = 0; f <= 22; f++) { const id = `p${n++}`, out = C.act(state, { t: 'down', id, at: at(s, f) }); assert.equal(out.length, 1); assert.deepEqual([out[0].t, out[0].s, out[0].f], ['pluck', s, f]); assert.ok(out[0].v > 0.5 && !out[0].d); C.act(state, { t: 'up', id }); }
  assert.equal(C.noteName(0, 0), 'E2'); assert.equal(C.noteName(5, 22), 'D6'); assert.equal(C.midi(1, 12), 57);
});
test('the state is plain data, and the same visitor gets the same guitar', () => {
  const play = () => { const s = C.create({ seed: 9, options: { exercise: 'guided' } }), out = run(s, 12, C.bot(0.6)); return JSON.stringify([s, out]); }; assert.equal(play(), play());
  const s = C.create(); C.act(s, { t: 'chord', name: 'G' }); run(s, 0.3); assert.deepEqual(JSON.parse(JSON.stringify(s)), s);
});
test('a tapped note rings a moment, then the lifted finger stops it; a held one rings on; an open string is not stopped', () => {
  const s = C.create(); C.act(s, { t: 'down', id: 1, at: at(2, 5) }); run(s, 0.05); C.act(s, { t: 'up', id: 1 }); const out = run(s, 1); assert.deepEqual(kinds(out), ['damp']); assert.ok(Math.abs(out[0].at - C.RINGS) < 0.02); assert.equal(out[0].q, C.LIFT); assert.ok(s.strings[2].ring < 0.01);
  C.act(s, { t: 'down', id: 2, at: at(2, 5) }); assert.deepEqual(run(s, 2), []); assert.ok(s.strings[2].ring > 0.05); assert.equal(C.act(s, { t: 'up', id: 2 }).length, 0); assert.deepEqual(kinds(run(s, 0.1)), ['damp'], 'at once after a long hold');
  C.act(s, { t: 'down', id: 3, at: at(4, 0) }); C.act(s, { t: 'up', id: 3 }); assert.deepEqual(run(s, 2), []);
});
test('a finger drawn across the neck strums: every string once, each at the fret below the finger, no note bent on the way', () => {
  const across = (fret, seconds, from = 0, to = 5, hz = 60) => { const s = C.create(), out = [...C.act(s, { t: 'down', id: 1, at: at(from, fret), now: 1 })], n = Math.round(seconds * hz); for (let i = 1; i <= n; i++) out.push(...C.act(s, { t: 'move', id: 1, at: at(from, fret, (to - from) * i / n), now: 1 + i / hz })); return { s, out }; };
  for (const [fret, seconds, hz] of [[5, 0.3, 60], [2, 0.12, 60], [9, 0.8, 120], [0, 0.4, 60], [3, 0.05, 60]]) {
    const { s, out } = across(fret, seconds, 0, 5, hz); assert.deepEqual(out.map((e) => [e.t, e.s, e.f]), [0, 1, 2, 3, 4, 5].map((k) => ['pluck', k, fret]), `fret ${fret} in ${seconds} s`);
    assert.equal(Object.keys(s.fingers).length, 1); if (fret) { assert.deepEqual([s.fingers[1].string, s.fingers[1].fret], [5, fret]); const later = run(s, 1); assert.deepEqual(later.map((e) => [e.t, e.s]), [0, 1, 2, 3, 4].map((k) => ['damp', k]), 'the strings it has left are stopped, the one it lies on is not'); }
  }
  assert.deepEqual(across(4, 0.3, 5, 0).out.map((e) => e.s), [5, 4, 3, 2, 1, 0], 'and upwards');
  const slow = across(7, 3, 2, 4).out, notes = slow.filter((e) => e.t === 'pluck').map((e) => e.s); assert.deepEqual(notes, [2, 3], 'slowly it bends its string until that slips away'); assert.ok(slow.some((e) => e.t === 'bend' && e.c === 1));
  const chord = C.create(); C.act(chord, { t: 'chord', name: 'Em', strum: false }); const open = [...C.act(chord, { t: 'down', id: 1, at: at(0, 0), now: 1 })]; for (let i = 1; i <= 12; i++) open.push(...C.act(chord, { t: 'move', id: 1, at: at(0, 0, 5 * i / 12), now: 1 + i / 60 })); assert.deepEqual(open.map((e) => e.f), C.CHORDS.Em, 'over the nut: what the chord holds');
});
test('hammer-on, pull-off, and a finger hidden behind another', () => {
  const s = C.create(); C.act(s, { t: 'down', id: 'a', at: at(3, 5) }); run(s, 0.3);
  assert.deepEqual(C.act(s, { t: 'down', id: 'b', at: at(3, 7) }).map((e) => [e.t, e.how, e.f]), [['fret', 'hammer', 7]]); run(s, 0.2);
  assert.deepEqual(C.act(s, { t: 'down', id: 'c', at: at(3, 6) }), []); assert.deepEqual(C.act(s, { t: 'up', id: 'c' }), []);
  assert.deepEqual(C.act(s, { t: 'up', id: 'b' }).map((e) => [e.t, e.how, e.f]), [['fret', 'pull', 5]]); assert.equal(C.heldFret(s, 3), 5);
  run(s, 60); C.act(s, { t: 'down', id: 'd', at: at(3, 9) }); // the string is silent by now: a finger alone would make no sound, so it is plucked
  assert.equal(s.strings[3].fret, 9); assert.ok(s.strings[3].ring > 0.5);
});
test('a finger moved along the string slides fret by fret; pushed aside it bends, by a semitone at most, and comes back', () => {
  const s = C.create(); C.act(s, { t: 'down', id: 1, at: at(4, 3) }); run(s, 0.2); const out = [];
  for (let i = 1; i <= 40; i++) out.push(...C.act(s, { t: 'move', id: 1, at: at(4, 0, 0, M.fingerU(3) + (M.fingerU(8) - M.fingerU(3)) * i / 40) })); assert.deepEqual(out.map((e) => [e.how, e.f]), [4, 5, 6, 7, 8].map((f) => ['slide', f]));
  const bends = []; for (let i = 1; i <= 24; i++) bends.push(...C.act(s, { t: 'move', id: 1, at: at(4, 8, -i / 20) })); assert.ok(bends.every((e) => e.t === 'bend' && e.c >= 0 && e.c <= 1)); assert.equal(bends.at(-1).c, 1); assert.ok(s.strings[4].bend < 0, 'drawn toward the side it is pushed to');
  assert.deepEqual(C.act(s, { t: 'move', id: 1, at: at(4, 8, 0.1) }).map((e) => e.c), [0], 'a finger\'s own unrest bends nothing');
  assert.deepEqual(C.act(s, { t: 'move', id: 1, at: at(4, 0, 0, 0.2) }).map((e) => e.f), [22], 'the last fret is the end'); assert.deepEqual(C.act(s, { t: 'move', id: 1, at: at(4, 0, 0, 1.03) }).map((e) => e.f), [1]);
});
test('a finger that trembles on the border between two frets does not flutter', () => {
  const s = C.create(); C.act(s, { t: 'down', id: 1, at: at(1, 4) }); const wide = M.share(3) - M.share(4), edge = M.share(4) - M.PAST * (M.share(4) - M.share(5)); let n = 0;
  for (let i = 0; i < 60; i++) n += C.act(s, { t: 'move', id: 1, at: at(1, 0, 0, edge + 0.08 * wide * Math.sin(i)) }).length; assert.equal(n, 0); assert.equal(C.act(s, { t: 'move', id: 1, at: at(1, 5) })[0].f, 5);
  for (let f = 1; f <= 21; f++) { assert.ok(!M.leftFret(M.fingerU(f), f)); assert.ok(M.leftFret(M.fingerU(f + 1), f)); assert.ok(M.leftFret(M.fingerU(f), f + 1)); }
});
test('points: whole numbers that better playing raises, up to 1600, and a moment for everything worth a reaction', () => {
  const play = (mode, skill) => { const s = C.create({ options: { exercise: mode } }), think = skill === null ? () => ({}) : C.bot(skill), seen = []; for (let i = 0; i < 60 / C.STEP && !C.result(s); i++) { C.step(s, think(s)); seen.push(...C.moments(s)); } return { r: C.result(s), seen }; };
  for (const mode of ['guided', 'timed']) {
    const { r, seen } = play(mode, 1); assert.ok(Number.isInteger(r.score) && r.score > 1300 && r.score <= 1600, `${mode} ${r.score}`); assert.equal(seen.filter((m) => m.t === 'right').length, 16); assert.equal(seen.filter((m) => m.t === 'right').reduce((n, m) => n + m.points, 0), r.score); assert.deepEqual([seen.at(-1).t, seen.at(-1).score], ['end', r.score]); assert.equal(play(mode, null).r, null);
  }
  const marks = [1, 0.7, 0.3].map((skill) => play('timed', skill).r.score); assert.ok(marks[0] > marks[1] && marks[1] > marks[2] && marks[2] >= 0, `${marks}`);
  const s = C.create({ options: { exercise: 'timed' } }); C.act(s, { t: 'down', id: 1, at: at(...C.ROW[0]) }); C.act(s, { t: 'up', id: 1 }); for (let i = 0; i < 12 / C.STEP; i++) C.step(s, {}); const seen = C.moments(s); assert.equal(seen.filter((m) => m.t === 'missed').length, 15); assert.equal(C.result(s).score, 100); assert.equal(C.result(s).ok, false);
  const free = C.create(); C.act(free, { t: 'strum' }); assert.deepEqual(C.moments(free), []); assert.equal(C.result(free), null);
});
test('several steps in one frame lose no sound, and nobody listening fills no memory', () => {
  const s = C.create(); C.step(s, { events: [{ t: 'down', id: 1, at: at(1, 4) }] }); C.step(s, { events: [{ t: 'down', id: 2, at: at(1, 6) }] }); C.step(s, {}); assert.deepEqual(C.take(s).map((e) => e.t), ['pluck', 'fret']); assert.deepEqual(C.take(s), []);
  for (let i = 0; i < 2000; i++) C.step(s, { events: [{ t: 'strum' }] }); assert.ok(s.out.length <= 250);
});
test('keys by code as by name; the numbers belong to the pedals', () => { for (const [code, name] of [['KeyG', 'g'], ['Space', ' '], ['NumpadEnter', 'Enter'], ['ArrowLeft', 'ArrowLeft']]) { assert.ok(C.key(code), code); assert.deepEqual(C.key(code), C.key(name)); assert.deepEqual(C.key(code, { up: true }), C.key(name, { up: true })); } assert.deepEqual(C.key('KeyA', { shift: true }), { t: 'chord', name: 'Am' }); for (const n of ['KeyQ', 'Digit1', 'Digit6', 'Numpad1', 'Digit0', '3', 'ShiftLeft', 'F5']) assert.equal(C.key(n), null); });
test('a strip on the screen can stand for the strings over the body', () => {
  const s = C.create(); C.act(s, { t: 'chord', name: 'Em', strum: false }); const out = [...C.act(s, { t: 'down', id: 1, at: M.strip(-0.5), now: 0 }), ...C.act(s, { t: 'move', id: 1, at: M.strip(5.4), now: 0.08 })]; assert.deepEqual(out.map((e) => [e.s, e.f]), [[0, 0], [1, 2], [2, 2], [3, 0], [4, 0], [5, 0]]);
});
test('a drag over the strings strums each once, in order, with the time between them and the strength of the hand', () => {
  const swipe = (s, id, from, to, seconds, u = 0.15) => { const out = [...C.act(s, { t: 'down', id, at: at(0, 0, from, u), now: 0 })], n = Math.round(seconds * 60); for (let i = 1; i <= n; i++) out.push(...C.act(s, { t: 'move', id, at: at(0, 0, from + (to - from) * i / n, u), now: i / 60 }).map((e) => ({ ...e, d: (i - 1) / 60 + (e.d || 0) }))); C.act(s, { t: 'up', id }); return out; };
  const s = C.create(), fast = swipe(s, 1, -1, 6, 0.12), slow = swipe(s, 2, 6, -1, 0.6);
  assert.deepEqual(fast.map((e) => e.s), [0, 1, 2, 3, 4, 5]); assert.deepEqual(slow.map((e) => e.s), [5, 4, 3, 2, 1, 0]); for (const l of [fast, slow]) for (let i = 1; i < 6; i++) assert.ok(l[i].d > l[i - 1].d); assert.ok(fast[2].v > slow[2].v + 0.2);
  const still = C.create(); C.act(still, { t: 'down', id: 1, at: at(2, 0, 0, 0.1), now: 0 }); let again = 0; for (let i = 0; i < 50; i++) again += C.act(still, { t: 'move', id: 1, at: at(2, 0, 0.2 * Math.sin(i), 0.1), now: i / 60 }).length; assert.equal(again, 0, 'a finger that trembles on a string does not pluck it again');
  const bridge = C.create(); assert.ok(C.act(bridge, { t: 'down', id: 1, at: at(2, 0, 0, 0.05) })[0].p < 0.06, 'plucked where the finger is');
  C.act(bridge, { t: 'down', id: 2, at: at(3, 7) }); assert.equal(C.act(bridge, { t: 'down', id: 3, at: at(3, 0, 0, 0.1) })[0].f, 7, 'two hands: the left holds, the right plucks');
});
test('chords: the button shows the shape and strums it, strings not in it stay silent, fingers can add to it', () => {
  const E = { E: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'], A: ['A2', 'E3', 'A3', 'C#4', 'E4'], D: ['D3', 'A3', 'D4', 'F#4'], G: ['G2', 'B2', 'D3', 'G3', 'B3', 'G4'], C: ['C3', 'E3', 'G3', 'C4', 'E4'], Em: ['E2', 'B2', 'E3', 'G3', 'B3', 'E4'], Am: ['A2', 'E3', 'A3', 'C4', 'E4'] };
  for (const [name, notes] of Object.entries(E)) { const s = C.create(), out = C.act(s, { t: 'chord', name }).filter((e) => e.t === 'pluck'); assert.deepEqual(out.map((e) => C.noteName(e.s, e.f)), notes); assert.ok(out.every((e, i) => !i || (e.d > (out[i - 1].d || 0) && e.d < 0.12))); }
  const s = C.create(); C.act(s, { t: 'chord', name: 'D' }); run(s, 0.2); const drag = C.act(s, { t: 'down', id: 1, at: at(0, 0, -0.9, 0.15), now: 0 }); drag.push(...C.act(s, { t: 'move', id: 1, at: at(0, 0, 5.6, 0.15), now: 0.1 })); assert.deepEqual(drag.map((e) => e.s), [2, 3, 4, 5]);
  C.act(s, { t: 'down', id: 2, at: at(5, 3) }); assert.equal(C.heldFret(s, 5), 3); C.act(s, { t: 'up', id: 2 }); assert.equal(C.heldFret(s, 5), 2);
  const off = C.act(s, { t: 'chord', name: null }); assert.ok(off.every((e) => e.t === 'damp')); assert.equal(C.heldFret(s, 5), 0);
  assert.deepEqual(C.act(s, { t: 'strum', up: true }).map((e) => e.s), [5, 4, 3, 2, 1, 0]); assert.deepEqual(C.act(s, { t: 'hush' }), [{ t: 'damp', s: -1, q: C.HAND }]); run(s, 0.5); assert.ok(s.strings.every((x) => x.ring < 0.01));
});
test('the keyboard reaches everything', () => {
  const s = C.create(), tap = (...names) => names.flatMap((n) => { const [name, shift] = n.startsWith('+') ? [n.slice(1), true] : [n, false], e = C.key(name, { shift }); return e ? C.act(s, e) : []; });
  assert.deepEqual(tap('Enter').map((e) => [e.t, e.s, e.f]), [['pluck', 0, 3]]); assert.deepEqual(tap('ArrowLeft', 'ArrowLeft').map((e) => [e.how, e.f]), [['slide', 4], ['slide', 5]]); assert.deepEqual(tap('b').map((e) => e.c), [1]); assert.deepEqual(C.act(s, C.key('b', { up: true })).map((e) => e.c), [0]); C.act(s, C.key('Enter', { up: true })); assert.equal(Object.keys(s.fingers).length, 0);
  tap('ArrowDown', 'ArrowDown', 'ArrowRight'); assert.deepEqual(s.cursor, { string: 2, fret: 4 }); for (let i = 0; i < 30; i++) tap('ArrowRight', 'ArrowUp'); assert.deepEqual(s.cursor, { string: 0, fret: 0 }); assert.deepEqual(tap('Enter').map((e) => [e.t, e.f]), [['pluck', 0]]); C.act(s, C.key('Enter', { up: true }));
  for (let string = 0; string < 6; string++) { assert.deepEqual(tap('Enter').map((e) => [e.s, e.f]), [[string, 0]]); C.act(s, C.key('Enter', { up: true })); tap('ArrowDown'); } // (every open string, by the finger)
  for (const [k, name] of [['e', 'E'], ['+E', 'Em'], ['a', 'A'], ['+A', 'Am'], ['d', 'D'], ['g', 'G'], ['c', 'C']]) { tap(k); assert.equal(s.chord, name); } tap('o'); assert.equal(s.chord, null);
  assert.equal(tap(' ').length, 6); assert.equal(tap('+ ')[0].s, 5); assert.equal(tap('m')[0].t, 'damp'); for (const n of ['Escape', 'Tab', 'q', 'F5']) assert.equal(C.key(n), null); assert.equal(C.key('Enter', { repeat: true }), null);
});
test('the exercise: a good player finishes, a careless one is told, a player in time succeeds, one who is not does not', () => {
  const play = (mode, skill, seed = 1) => { const s = C.create({ seed, options: { exercise: mode } }), brain = C.bot(skill); for (let i = 0; i < 60 / C.STEP && !C.result(s); i++) C.step(s, brain(s)); return C.result(s); };
  const good = play('guided', 1); assert.deepEqual([good.ok, good.right, good.wrong], [true, 16, 0]); assert.ok(good.seconds < 8); const poor = play('guided', 0.1); assert.ok(poor.ok && poor.wrong > 0 && poor.seconds > good.seconds);
  const beat = play('timed', 1); assert.deepEqual([beat.ok, beat.inTime], [true, 16]); const off = play('timed', 0); assert.equal(off.ok, false); assert.ok(off.inTime < 12);
  const free = C.create(); run(free, 5, C.bot(1)); assert.equal(C.result(free), null);
  const s = C.create({ options: { exercise: 'guided' } }); assert.deepEqual(C.lights(s).map((l) => [l.string, l.fret, l.bright]), [[0, 3, 1], [1, 0, 0.35]]); C.act(s, { t: 'down', id: 1, at: at(0, 3) }); assert.equal(s.exercise.next, 1); C.act(s, { t: 'down', id: 2, at: at(0, 5) }); assert.equal(s.exercise.next, 2, 'the same note at another place on the neck is right too');
  const idle = C.create({ options: { exercise: 'timed' } }); run(idle, 20); assert.equal(C.result(idle), null, 'the beat waits for the first note'); C.act(idle, { t: 'down', id: 1, at: at(0, 3) }); run(idle, 12); assert.equal(C.result(idle).ok, false);
});
test('the row is a scale, all in the first position, within what a phone shows', () => {
  const m = C.ROW.map(([s, f]) => C.midi(s, f)), up = m.slice(0, 9); up.forEach((v, i) => assert.ok(!i || v > up[i - 1])); m.slice(8).forEach((v, i, l) => assert.ok(!i || v < l[i - 1])); assert.ok(C.ROW.every(([, f]) => f <= 3)); assert.deepEqual([...new Set(m.map((v) => v % 12))].sort((a, b) => a - b), [2, 4, 7, 9, 11]);
});
test('the rules and the sound agree on how long things last', () => {
  assert.equal(C.HAND, DAMP.touch); assert.equal(C.LIFT, DAMP.release); const s = C.create(); for (let k = 0; k < 6; k++) { C.act(s, { t: 'pluck', string: k }); assert.equal(s.strings[k].dies, STRING[k].low); } C.act(s, { t: 'down', id: 1, at: at(2, 12) }); assert.ok(Math.abs(s.strings[2].dies - STRING[2].low * 0.5 ** 0.7 / FINGER_LOSS) < 1e-9);
});
test('what the rules ask for is what sounds: from a touch on the neck to the pitch in the loudspeaker', () => {
  for (const [s, f] of [[0, 1], [1, 3], [2, 9], [3, 14], [4, 5], [5, 22]]) { const state = C.create(), events = C.act(state, { t: 'down', id: 1, at: at(s, f) }), { left } = A.play(events, 1.2); assert.ok(Math.abs(A.cents(left, 48000, 440 * 2 ** ((C.midi(s, f) - 69) / 12), 4800, 48000)) < 0.6, `string ${s} fret ${f}`); }
});

test('the most right notes in a row: a wrong one ends the row, the longest is kept', () => {
  const s = C.create({ options: { exercise: 'guided' } }), press = (k, f, id) => { C.act(s, { t: 'down', id, at: at(k, f) }); C.act(s, { t: 'up', id }); for (let i = 0; i < 6; i++) C.step(s, {}); };
  C.ROW.forEach(([k, f], i) => { if (i === 10) press(k, f + 2, 100); press(k, f, i + 1); }); for (let i = 0; i < 4 / C.STEP && !C.result(s); i++) C.step(s, {}); const r = C.result(s); assert.deepEqual([r.right, r.wrong, r.streak], [16, 1, 10]);
});
