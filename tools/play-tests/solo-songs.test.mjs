// The twelve solos and their band, checked as music and as something a hand can play. What is known of the old works stands here once more, written out
// by itself (for the eight in solo-pieces.js in solo-scores.mjs), so that a slip in the songs cannot hide.   node --test tools/play-tests/solo-songs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SONGS, KEYS, song, REACH, PATTERNS } from '../../play/20270204/solo-songs.js';
import { bandEvents, soloEvents, noteEvents, bendAt, barre, drum, DRUMS, bassNote } from '../../play/20270204/solo-band.js';
import { SCORES } from './solo-scores.mjs';
import { MIDI, GUITARS } from '../../play/20270204/guitar-map.js';
import { dry, mono, readNotes } from '../studio-play-20270119/solo-measure.mjs';

const near = (a, b, by = 1e-6) => Math.abs(a - b) < by, all = KEYS.map((key) => song(key)), pc = (m) => ((m % 12) + 12) % 12;
const inBars = (s, a, b) => s.notes.filter((n) => n.beat >= (a - 1) * s.beatsInBar - 1e-6 && n.beat < b * s.beatsInBar - 1e-6), midis = (s, a, b) => inBars(s, a, b).map((n) => n.midi);
const steps = (list) => list.slice(1).map((m, i) => m - list[i]), strings = (n) => [[n.string, n.fret], ...(n.also || [])];
const inScale = (s, root, scale, a = 1, b = 999) => inBars(s, a, b).every((n) => scale.includes(pc(n.midi - root)));
const HARMONIC = [0, 2, 3, 5, 7, 8, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], EITHER = [0, 2, 3, 5, 7, 8, 9, 10, 11];

const PUBLISHED = { stlouis: ['W. C. Handy', 1914], elise: ['Ludwig van Beethoven', 1867], entertainer: ['Scott Joplin', 1902], mountain: ['Edvard Grieg', 1888], fifth: ['Ludwig van Beethoven', 1809], csardas: ['Vittorio Monti', 1904], toccata: ['Johann Sebastian Bach', 1833], march: ['Wolfgang Amadeus Mozart', 1784], moonlight: ['Ludwig van Beethoven', 1802], asturias: ['Isaac Albéniz', 1892], summer: ['Antonio Vivaldi', 1725], caprice: ['Niccolò Paganini', 1820] };
test('twelve songs, easy to hard, real ones only, each published before 1931', () => {
  assert.deepEqual(KEYS, Object.keys(PUBLISHED)); assert.deepEqual(SONGS.map((s) => s.level), KEYS.map((key, i) => i + 1)); assert.deepEqual(SONGS.map((s) => s.composer), Object.values(PUBLISHED).map(([who]) => who)); assert.ok(Object.values(PUBLISHED).every(([, year]) => year < 1931));
  for (const s of SONGS) { const full = song(s.key); for (const k of ['name', 'composer', 'words', 'level', 'bpm', 'seconds']) assert.equal(s[k], full[k]); assert.ok(s.words.length < 75); }
  for (const name of ['solo-songs.js', 'solo-pieces.js']) { const text = fs.readFileSync(new URL(`../../play/20270204/${name}`, import.meta.url), 'utf8'); assert.ok(text.length < 40 * 1024, `${text.length} bytes`); assert.ok(!/[\u3000-\u9fff\uff00-\uffef]/.test(text)); assert.ok(!/pachelbel|canon in|our own'|late shift/i.test(text)); }
});
test('each lasts 60 to 100 seconds, leaves two seconds to look, and is plain data', () => {
  for (const s of all) {
    assert.ok(s.seconds >= 60 && s.seconds <= 100, `${s.key} ${s.seconds}`); assert.ok(s.notes[0].at + s.lead >= 2, s.key); assert.ok(s.click.length >= 4 && s.click[0] >= -s.lead - 1e-9 && near(s.click.at(-1), -60 / s.bpm));
    assert.deepEqual(JSON.parse(JSON.stringify(s)), s); assert.equal(song(s.key), s);
    assert.equal(s.sections.reduce((n, x) => n + x.bars, 0), s.bars.length - 1); s.sections.forEach((x) => assert.equal(x.at, s.bars[x.bar])); s.bars.slice(1).forEach((t, i) => assert.ok(t > s.bars[i]));
    s.notes.forEach((n, i) => { const next = s.notes[i + 1]; assert.equal(n.i, i); if (next) { assert.ok(next.at > n.at); assert.ok(n.beat + n.beats <= next.beat + 1e-6); } for (const k of ['at', 'long', 'beat', 'beats', 'midi', 'strength']) assert.ok(Number.isFinite(n[k])); assert.ok(n.strength > 0.3 && n.strength <= 1); assert.ok([1, 2, 3].includes(n.tile)); });
    assert.ok(s.notes[0].phrase); assert.ok(s.notes.at(-1).at + s.notes.at(-1).long <= s.seconds + 1e-9);
  }
});
test('every bar is full and every bar line is met: a note begins, sounds on, or a rest was written', () => { for (const s of all) for (let b = 1; b < s.bars.length; b++) { const from = (b - 1) * s.beatsInBar, last = s.notes.filter((n) => n.beat < from - 1e-6).at(-1), on = last && last.beat + last.beats > from + 1e-6; assert.ok(inBars(s, b, b).length || on || (s.key === 'fifth' && b === 57), `${s.key} bar ${b} is empty`); if (!SCORES[s.key]) assert.ok(!on, `${s.key} bar ${b} runs over`); } }); // (bar 57 of the symphony is a general rest)

test('every note lies on the neck where it sounds, and no string has two at once', () => {
  for (const s of all) {
    const free = Array(6).fill(-1); for (const n of s.notes) { const places = strings(n); assert.equal(MIDI[n.string] + n.fret, n.midi); assert.equal(new Set(places.map((p) => p[0])).size, places.length);
      for (const [k, f] of places) { assert.ok(k >= 0 && k <= 5 && f >= 0 && f <= 22); assert.ok(n.at >= free[k] - 1e-9, `${s.key} beat ${n.beat}: string ${k} still sounds`); free[k] = n.at + n.long; assert.ok(MIDI[k] + f <= n.midi, 'the leading note is the highest'); } }
  }
});
test('a hand gets there: never wider than five frets, no jump faster than a hand moves', () => {
  for (const s of all) {
    let last = null; for (const n of s.notes) {
      const down = strings(n).map((p) => p[1]).filter(Boolean); if (!down.length) continue; const low = Math.min(...down), high = Math.max(...down); assert.ok(high - low <= 4, `${s.key} beat ${n.beat}: ${down}`);
      // (four fingers over five frets: only what lies outside has to be travelled)
      if (last) { const dt = n.at - last.at, way = Math.max(0, high - last.low - 4, last.high - low - 4); assert.ok(way <= 1 + REACH * dt + 1e-6, `${s.key} beat ${n.beat}: ${way} frets in ${(1000 * dt).toFixed(0)} ms`); }
      last = { at: n.at, low, high };
    }
    // what is played within a tenth of a second and a half lies under one hand that moves once at most
    s.notes.forEach((n, i) => { const p = s.notes[i - 1]; if (!p) return; const dt = n.at - p.at; assert.ok(Math.abs(n.hand - p.hand) <= 1 + REACH * dt + 1e-6, `${s.key} beat ${n.beat}`); if (n.fret) assert.ok(n.fret >= n.hand && n.fret <= n.hand + 4); });
  }
});
test('no more than ten notes a second, and the first song is the slowest', () => { const fast = all.map((s) => Math.max(...s.notes.slice(1).map((n, i) => 1 / (n.at - s.notes[i].at)))); fast.forEach((v, i) => assert.ok(v < 10, `${KEYS[i]} ${v}`)); assert.ok(all[0].notes.length < 260); });
test('slurs, slides, bends and shakes are where a guitarist can do them', () => {
  let bends = 0, shakes = 0, slurs = 0, slides = 0, chords = 0;
  for (const s of all) s.notes.forEach((n, i) => {
    const p = s.notes[i - 1]; if (n.how !== 'pick') { assert.equal(n.string, p.string); assert.ok(near(p.beat + p.beats, n.beat)); if (n.how === 'hammer') assert.ok(n.fret > p.fret && n.fret - p.fret <= 4); if (n.how === 'pull') assert.ok(n.fret < p.fret && p.fret - n.fret <= 4); if (n.how === 'slide') { slides++; assert.ok(n.fret !== p.fret); } else slurs++; } if (n.glide) slides++;
    if (n.bend) { bends++; assert.ok(n.string >= 2 && n.fret >= 5, `${s.key} beat ${n.beat}`); assert.ok(n.bend.at(-1)[1] <= 2); assert.ok(n.long > 0.15); } if (n.vib) { shakes++; assert.ok(n.long > 0.3 && n.fret > 0); } if (n.also) chords++;
  });
  assert.ok(bends >= 3 && shakes >= 40 && slurs >= 50 && slides >= 8 && chords >= 40, `${[bends, shakes, slurs, slides, chords]}`);
});

// The printed notes once more, by name (b# = the c above it, f## = g), as read from public-domain editions; 'x11' = eleven times. Numbers in brackets are bars of the work.
const named = (text) => text.trim().split(/\s+/).flatMap((w) => { const [, letter, sign, octave, times] = /^([a-g])(##|#|b)?(\d)(?:x(\d+))?$/.exec(w); return Array(+(times || 1)).fill(12 * (+octave + 1) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[letter] + ({ '#': 1, '##': 2, b: -1 }[sign] || 0)); });
const asPrinted = (s, list) => { for (const [a, b, text, up = 0] of list) assert.deepEqual(midis(s, a, b), named(text).map((m) => m + up), `${s.key}, bars ${a} to ${b}`); };
const topOf = (s, bar) => { const n = inBars(s, bar, bar).at(-1); return strings(n).map(([k, f]) => MIDI[k] + f); };
test('Moonlight: Beethoven\'s notes, bar by bar', () => {
  const s = song('moonlight'); assert.equal(s.beatsInBar, 4); assert.equal(s.bars.length - 1, 34);
  const one = 'g#2 c#3 e3 g#3 c#3 e3 g#3 c#4 e3 g#3 c#4 e4 g#3 c#4 e4', rise = `${one} g#4 c#4 e4 g#4 c#5 e4 g#4 c#5 e5 g#4 c#5 e5 g#5 g#5`;
  asPrinted(s, [[1, 2, rise], [28, 29, rise], [13, 13, one], // (1, 2; the return, 15)
    [3, 4, 'g#2 b#2 d#3 g#3 b#2 d#3 g#3 b#3 d#3 g#3 b#3 d#4 g#3 b#3 d#4 g#4 b#3 d#4 g#4 b#4 d#4 g#4 b#4 d#5 g#4 b#4 d#5 g#5 g#5'],
    [5, 6, 'c#3 e#3 g#3 c#4 e#3 g#3 c#4 e#4 g#3 c#4 e#4 g#4 c#4 e#4 g#4 c#5 e#4 g#4 c#5 e#5 g#4 c#5 e#5 g#5 c#5 e#5 g#5 c#6 c#6'],
    [7, 8, 'c#3 f#3 a3 c#4 c#4 f#4 a4 c#5 c#5 f#5 a5 c#6 c#6 c#3 e3 f##3 c#4 c#4 e4 f##4 c#5 c#5 e5 f##5 c#6 c#6'],
    [9, 10, 'b#5 g#4 g#5 g#4 g#5 a#4 g#5 b#4 g#5 c#5 g#5 d#5 g#5 b#4 g#5 d#5 g#5 c#5 g#5 f#5 g#5 e5 g#5 d#5 g#5 c#5 g#5 b#4 g#5 a4 f##5'],
    [11, 12, 'g#4 g#5 a4 f##5 g#4 g#5 a4 f##5 g#4 g#5 a4 f##5 g#4 g#5 a4 f##5 g#5 g#3'], // (13, 14: the stop on G sharp)
    [14, 14, 'g#4 c#4 e4 g#4 c#5 e4 g#4 c#5 e5 e5 g#5 c#6 c#6 c#6'], // (16; its last chord has E on top, two frets beyond this neck)
    [15, 16, 'e3 f##3 c#4 e4 f##3 c#4 e4 f##4 c#4 e4 f##4 c#5 e4 f##4 c#5 e5 f##4 c#5 e5 f##5 c#5 e5 f##5 c#6 e5 f##5 c#6 c#6 c#6'],
    [17, 18, 'd#3 a#3 c#4 d#4 a#3 c#4 d#4 a#4 c#4 d#4 a#4 c#5 d#4 a#4 c#5 d#5 a#4 c#5 d#5 a#5 c#5 d#5 a#5 c#6 a#5 d#5 c#5 a#5 d#5 c#5 a#4'],
    [19, 22, 'b4 d#5 b4 g#4 g#4 f##4 f##4 d#5 f##4 a#4 g#4 g#4 d#5 g#4 b4 a#4 a#4 d#5 a#4'], // (21 to 24, the second theme)
    [23, 27, 'b4 d#5 d#5 d#5 b4 g#4 g#4 f##4 f##4 f##4 d#5 f##4 a#4 g#4 g#4 g#4 d#5 g#4 b4 a#4 a#4 a#4 d#5 a#4 b#4 c#5'], // (25 to 29, an octave lower)
    [30, 31, 'e4 c#5 g#5 f#4 b#4 g#5 g#5 e4 g#4 c#5 e5 g#4 c#5 e5 g#5 c#5 e5 g#5 c#6 e5 g#5 c#6'], // (196, 197)
    [32, 34, 'g#5 c#6 g#5 e5 c#6 g#5 e5 c#5 g#5 e5 c#5 g#4 e5 c#5 g#4 e4 c#5 g#4 e4 c#4 g#4 e4 c#4 g#3 e4 c#4 g#3 e3 c#4 g#3 e3 g#3 c#3 c#5']]); // (198 to 200; the first note is E, beyond the neck)
  assert.deepEqual(inBars(s, 19, 20).map((n) => n.beats), [1, 2, 0.75, 0.25, 1, 1.5, 0.5, 0.75, 0.25]); assert.deepEqual(inBars(s, 23, 23).map((n) => n.beats), [0.5, 1, 1, 0.5, 0.5, 0.5]);
  for (const bar of [2, 4, 6, 7, 8, 14, 16, 29]) { const hits = inBars(s, bar, bar).filter((n) => n.also); assert.deepEqual(hits.map((n) => n.beat - (bar - 1) * 4), [3, 3.5]); assert.ok(hits.every((n) => n.accent)); }
  for (const [bar, text] of [[2, 'g#5 e5 c#5 g#4'], [4, 'g#5 d#5 b#4 g#4'], [6, 'c#6 g#5 e#5'], [7, 'c#6 f#5 c#5'], [8, 'c#6 f##5 c#5']]) assert.deepEqual(topOf(s, bar), named(text));
  // the left hand: C#, B#, B, A, A; G#; A# and F## before the theme, whose bass walks G#, A#, B, F##; F# and E out of it
  const lows = Array.from({ length: 27 }, (u, b) => s.band.chords.find((c) => near(c.beat, 4 * b)).bass); assert.deepEqual(lows, [1, 1, 0, 0, 11, 11, 9, 9, 8, 8, 8, 8, 1, 1, 10, 10, 7, 7, 8, 10, 11, 7, 8, 10, 11, 7, 6]);
  const bass = bandEvents(s).filter((e) => e.what === 'bass' && e.at < s.bars[2] - 0.01).map((e) => e.midi); assert.deepEqual(bass.slice(0, 8), [37, 44, 37, 44, 37, 44, 37, 44]); // rocking between C# and G# as the left hand does
});
test('Mountain King: the theme, its answer, higher each time, and faster all the way', () => {
  const s = song('mountain'), theme = [47, 49, 50, 52, 54, 50, 54, 53, 49, 53, 52, 48, 52, 47, 49, 50, 52, 54, 50, 54, 59, 57, 54, 50, 54, 57], answer = [54, 56, 58, 59, 61, 58, 61, 62, 58, 62, 61, 58, 61, 54, 56, 58, 59, 61, 58, 61, 62, 58, 62, 61];
  for (const [bar, up] of [[1, 0], [9, 12], [17, 24]]) { assert.deepEqual(midis(s, bar, bar + 3), theme.map((m) => m + up)); assert.deepEqual(midis(s, bar + 4, bar + 7), answer.map((m) => m + up)); }
  assert.deepEqual(inBars(s, 1, 2).map((n) => n.beats), [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 0.5, 0.5, 1, 0.5, 0.5, 1]); // six eighths and a quarter; eighth, eighth, quarter twice
  const length = s.bars.slice(1).map((t, i) => t - s.bars[i]); length.slice(1).forEach((v, i) => assert.ok(v <= length[i] + 1e-9, 'never slower')); assert.ok(length[0] / length.at(-1) > 1.9);
  assert.ok(inBars(s, 1, 4).every((n) => n.strength < 0.6) && inBars(s, 33, 33).every((n) => n.strength > 0.9)); assert.equal(Math.max(...s.notes.map((n) => n.midi)), 86);
});
// The eight pieces of solo-pieces.js against the lists taken from their scores: every beginning, every length, every pitch, nothing more and nothing less.
const pitch = (name) => named(name)[0], printedBars = (key) => { const { unit, up, bars } = SCORES[key], out = []; bars.split('\n').forEach((row, b) => { const [label, text] = row.split(' | '); let at = 0; for (const word of text.split(' ')) { const [, what, long] = /^(.+):([\d.]+)$/.exec(word), [print, play] = what.split('>'); out.push({ b, label, at: at * unit, long: long * unit, print: /^[-_]$/.test(print) ? print : print.split('+').map((p) => pitch(p) + up), play: play === undefined ? null : play === '-' ? [] : play.split('+').map(pitch) }); at += +long; } out.at(-1).end = at * unit; }); return out; };
for (const key of Object.keys(SCORES)) test(`${key}: the notes of the score, bar by bar`, () => {
  const s = song(key), words = printedBars(key), want = []; for (const w of words) { if (w.end !== undefined) assert.ok(near(w.end, s.beatsInBar, 2e-3), `bar ${w.label} of the list has ${w.end}`); if (w.print === '-') continue; const beat = w.b * s.beatsInBar + w.at; if (w.print === '_' || (w.play && !w.play.length)) { want.at(-1).long = beat + w.long - want.at(-1).beat; continue; } want.push({ ...w, beat, sounds: w.play || w.print }); }
  assert.equal(words.at(-1).b + 1, s.bars.length - 1); assert.equal(s.notes.length, want.length);
  want.forEach((w, i) => { const n = s.notes[i], sounds = strings(n).map(([k, f]) => MIDI[k] + f); sounds[0] += n.bend ? n.bend.at(-1)[1] : 0; const where = `bar ${w.label}, note ${i}`; assert.ok(near(n.beat, w.beat, 2e-3), where); assert.ok(near(n.beats, w.long, 3e-3), `${where}: ${n.beats} for ${w.long}`); assert.deepEqual(sounds, w.sounds, where); });
  // what differs from the print is the same notes an octave or two away, or fewer of them; only the last chord may be fuller
  want.slice(0, -1).forEach((w) => { const print = w.print.map(pc); assert.ok(w.sounds.every((m) => print.includes(pc(m))), `bar ${w.label}: ${w.sounds} for ${w.print}`); }); const end = want.at(-1); if (words.at(-1).label !== '-') assert.ok(end.print.every((m) => end.sounds.map(pc).includes(pc(m))));
});
test('the parts everybody knows stand near the beginning', () => { for (const [key, a, b, text] of [['elise', 1, 3, 'e5 d#5 e5 d#5 e5 b4 d5 c5 a4 c4 e4 a4'], ['fifth', 1, 4, 'g4x3 eb4 f4x3 d4'], ['march', 1, 3, 'b4 a4 g#4 a4 c5 d5 c5 b4 c5 e5 f5 e5 d#5 e5'], ['stlouis', 1, 2, 'a#4 d5 b4 g4 eb4 e4 g4 bb4 a4'], ['entertainer', 4, 6, 'g2 g4 d3 d#3 e3 c4 e3 c4 e3 c4 c5 d5 d#5'], ['asturias', 1, 1, 'e3 b3x3 c4 b3 a3 b3x3 g3 b3'], ['toccata', 1, 1, 'a5 g5 a5 g5 f5 e5 d5 c#5 d5 a4 g4 a4 e4 f4 c#4 d4'], ['csardas', 1, 4, 'a3 bb3 a3 a4 f4 f4 g4 f4 e4 bb4']]) assert.deepEqual(midis(song(key), a, b), named(text), key); });
test('Summer: Vivaldi\'s violins, bar by bar', () => {
  const s = song('summer'); assert.equal(s.beatsInBar, 3); assert.equal(s.bars.length - 1, 50);
  asPrinted(s, [[1, 4, 'g4 g3x11 f4 g3x11 eb4 g3x11 d4 g3x8'], [5, 8, 'd5 d4x11 c5 d4x11 bb4 d4x11 a4 d4x8'], // (1 to 4, 6 to 9)
    [9, 16, 'd5 c5 bb4 a4 g4 f#4 e4 d4 c4 bb3 a3 g3x12 g3 g5 f5 eb5 d5 c5 bb4 a4 g4 f4 eb4 d4 c4x12 c4 bb5 a5 g5 f5 eb5 d5 c5 bb4 a4 g4 f4 eb4x12 eb4 d6 c6 bb5 a5 g5 f#5 e5 d5 c5 bb4 a4 g4x12'], // (10 to 17)
    [17, 18, 'bb5 g5 d5 bb4 bb5 g5 d5 bb4 bb5 g5 d5 bb4 d5 bb4 g4 d4 d5 bb4 g4 d4 d5 bb4 g4 d4'], // (29, 30)
    [24, 26, 'd5 d4 e4 f4 g4 a4 b4 c#5 d5 a4 b4 c#5 d5 e5 f5 g5 a5 d5 e5 f5 g5 a5 b5 c#6 d6'], // (38 to 40)
    [27, 36, 'd4x3 d5 f5 a5 bb5 d4x2 d5 g5 bb5 bb5 e4x2 e5 g5 bb5 a5 f4x2 c5 f5 a5 a5 d4x2 d5 f5 a5 g5 eb4x2 bb4 eb5 g5 g5 c4x2 c5 eb5 g5 g5 d4x2 b4 d5 g5 f5 d4x2 b4 d5 f5 eb5 eb4 f4 g4 ab4 b4 c5 d5 eb5'], // (55 to 64)
    [37, 44, 'f#4x12 d5 f4x3 d5 f4x3 d5 f4x3 e4x12 c5 eb4x3 c5 eb4x3 c5 eb4x3 d4x4 f#4 d4x3 a4 d4x3 bb4 d4x3 c5 d4x3 d5 d4x3 eb5 d4x3 f#5 d4x3 g5 d4x3 a5 d4x3 bb5 d4x3 c6 d4x3'], // (93 to 100)
    [45, 45, 'g4 d4 bb3 g3 g4 d4 bb3 g3 g4 d4 bb3 g3', 12], [46, 49, 'f#4x12 g4x4 bb4x4 d5x4 g5x4 bb5x4 g5x4 d5x4 bb4x4 g4x4']]); // (121, an octave higher; 123, 127 to 129)
  for (const [bar, low, high] of [[19, 'g4', 'b4'], [20, 'g4', 'c5'], [21, 'g4', 'c#5'], [22, 'a4', 'd5'], [23, 'a4', 'c#5']]) assert.deepEqual(midis(s, bar, bar), Array(6).fill(named(`${low} ${high}`)).flat()); // (32 to 35, 37)
  // under the solo violin the bass falls by fifths: D G C F B flat E flat A flat, then B, G and C
  assert.deepEqual(s.band.chords.filter((c) => c.beat >= 78 && c.beat < 108).map((c) => c.bass), [2, 7, 0, 5, 10, 3, 8, 11, 7, 0]);
});
test('Caprice: Paganini\'s theme and three of his variations, bar by bar', () => {
  const s = song('caprice'), half = 'a4 a4 a4 c5 b4 a4 e5 e4 e4 g#4 f#4 e4 a4 a4 a4 c5 b4 a4 e5 e4'; assert.equal(s.beatsInBar, 2); assert.equal(s.bars.length - 1, 60);
  asPrinted(s, [[1, 4, half], [5, 8, half], [9, 16, 'a5 a5 a5 bb5 a5 g5 f5 d5 d5 f5 e5 d5 g5 g5 g5 a5 g5 f5 e5 c5 c5 e5 d5 c5 f5 b4 b4 d5 c5 b4 e5 a4 a4 c5 b4 a4 f4 d#5 e4 e5 d5 b4 a4 a3'],
    [17, 19, 'e6 c6 a5 e5 c5 a4 b5 g#5 e5 b4 g#4 e4 e6 c6 a5 e5 c5 a4', -12], [20, 20, 'e5 e4'], [21, 24, 'a6 e6 c#6 a5 e5 c#5 a4 d5 f5 a5 d6 f6 g6 d6 b5 g5 d5 b4 g4 c5 e5 g5 c6 e6', -12], [25, 28, 'b5 g#5 f5 d5 b4 g#4 a5 e5 c5 a4 e4 c4 b4 d5 f5 e4 e5 g#4 a4 a3'], // (variation 1)
    [29, 32, 'a4 g#4 a4 g#4 a4 b4 c5 d5 e5 d#5 e5 d#5 e5 d5 c5 b4 a4 g#4 a4 g#4 a4 b4 c5 d5 e5 d#5 e5 d#5 e5 e4'], // (variation 2)
    [33, 40, 'a5 g#5 a5 g#5 a5 g5 f5 e5 d5 c#5 d5 c#5 d5 e5 f5 d5 g5 f#5 g5 f#5 g5 f5 e5 d5 c5 b4 c5 b4 c5 d5 e5 c5 f5 e5 f5 e5 f5 d5 c5 b4 e5 d#5 e5 d#5 e5 c5 b4 a4 b4 a#4 b4 a#4 b4 f5 e5 g#4 a4 g#4 a4 g#4 a4'],
    [41, 52, 'c5 a4 g#4 b4 e5 c5 a4 b4 d#5 f5 e5 a5 c#5 d5 e5 f5 f#5 g5 b4 c5 d5 d#5 e5 f5 b4 e5 a4 b4 f5 e5 g#4 b4 a4']]); // (variation 3)
  assert.deepEqual(inBars(s, 1, 4).map((n) => n.beat), [0, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.75, 5, 5.25, 5.5, 5.75, 6, 7]); assert.deepEqual(inBars(s, 15, 16).map((n) => n.beat - 28), [0, 0.75, 1, 1.25, 1.5, 1.75, 2, 3]);
  const roots = (a, b) => s.band.chords.filter((c) => c.beat >= 2 * (a - 1) - 1e-6 && c.beat < 2 * b - 1e-6).map((c) => c.name), start = ['Am', 'E7', 'Am', 'E'], on = ['A7', 'Dm', 'G7', 'C']; for (const a of [5, 17, 29, 41]) assert.deepEqual(roots(a, a + 7), [...start, ...on]);
  assert.ok(inBars(s, 41, 52).every((n) => n.also?.length === 1 && n.midi - (MIDI[n.also[0][0]] + n.also[0][1]) === 12), 'octaves'); assert.ok(inBars(s, 29, 40).filter((n) => n.how !== 'pick').length === 36, 'slurs');
  assert.ok(inBars(s, 57, 60).every((n) => strings(n).every(([k, f]) => [9, 1, 4, 11].includes(pc(MIDI[k] + f)))) && inBars(s, 57, 57).some((n) => pc(n.midi) === 1)); // A major at last
});
// (in the Mountain King's theme the tune rubs against a fifth that is held under it, as in Grieg's own first bars: there fewer)
const FREE = { mountain: 0.8, elise: 0.8, march: 0.78, asturias: 0.6, stlouis: 0.84, fifth: 0.84 }; // (tunes that lean on their neighbours: the march turns round its notes, Asturias has c over E minor in every bar)
test('what falls on the beat belongs to the chord, nearly nine times in ten', () => { for (const s of all) { let on = 0, ok = 0; for (const n of s.notes) { if (!near(n.beat, Math.round(n.beat))) continue; const c = s.band.chords.filter((x) => x.beat <= n.beat + 1e-6).at(-1), p = pc(n.midi + (n.bend ? n.bend.at(-1)[1] : 0)); on++; if (p === c.bass || c.tones.some((t) => pc(c.root + t) === p)) ok++; } assert.ok(ok / on > (FREE[s.key] || 0.86), `${s.key} ${ok} of ${on}`); } });
test('a real ending: the home chord struck on all it has, left to ring, with the band', () => {
  for (const s of all) { const n = s.notes.at(-1), c = s.band.chords.at(-1), home = pc(named(`${s.keyName.split(' ')[0].toLowerCase()}4`)[0]) + (/sharp/.test(s.keyName) ? 1 : 0), sounds = strings(n).map(([k, f]) => MIDI[k] + f); assert.equal(c.root, home); assert.equal(pc(Math.min(...sounds)), home); assert.ok(n.also.length >= 4 && n.long > 1); const inBar = (n.beat + 1e-6) % s.beatsInBar; assert.ok(near(inBar, 0, 1e-4) || near(inBar, 2, 1e-4), `${s.key}: on a strong beat, not ${inBar}`); const hit = bandEvents(s).filter((e) => near(e.at, n.at, 1e-6)); for (const what of ['drum', 'bass', 'chord', 'pad']) assert.ok(hit.some((e) => e.what === what), `${s.key} ${what}`); }
});

test('the band: every pattern is known, nothing outside the song, the drums mark fills and the click', () => {
  for (const s of all) {
    const list = bandEvents(s), lanes = new Set(list.filter((e) => e.what === 'drum').map((e) => e.lane)); assert.equal(list.filter((e) => e.lane === 'x').length, s.click.length); for (const k of ['k', 's', 'c']) assert.ok(lanes.has(k), `${s.key} ${k}`); assert.ok([...lanes].every((k) => DRUMS[k]));
    list.forEach((e, i) => { assert.ok(e.at >= (list[i - 1]?.at ?? -9)); assert.ok(e.at >= -s.lead - 1e-9 && e.at + e.long <= s.seconds + 1e-6, `${s.key} ${e.what} ${e.at}`); assert.ok(e.gain > 0 && e.gain < 1.15 && e.long > 0); }); assert.ok(list.filter((e) => e.what === 'bass').every((e) => e.midi >= 28 && e.midi <= 51));
    for (const e of list.filter((x) => x.what === 'chord')) e.places.forEach(([k, f]) => assert.ok(k >= 0 && k < 6 && f >= 0 && f <= 22)); const again = bandEvents(s); assert.deepEqual(again, list);
  }
  const steps3 = Object.entries(PATTERNS.drums).filter(([k]) => /3$/.test(k)); assert.ok(steps3.length > 4 && steps3.every(([, row]) => row.split(' ').every((lane) => lane.length === 13)));
  assert.deepEqual(barre({ root: 9, tones: [0, 3, 7] }), [[1, 0], [2, 2], [3, 2], [4, 1]]); // A minor
});
test('the band\'s sounds: full, finite, silent at both ends', () => { for (const lane of Object.keys(DRUMS)) for (const rate of [44100, 48000]) { const x = drum(lane, rate); let top = 0; for (const v of x) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } assert.ok(near(top, 1, 0.05), `${lane} ${top}`); assert.ok(Math.abs(x.at(-1)) < 1e-3); } const b = bassNote(33, 48000, GUITARS.telecaster.pickups); assert.ok(b.every(Number.isFinite) && Math.abs(b.at(-1)) < 1e-3); });

test('bends and shakes: up to the tone and round it, never down below the fret', () => {
  const n = song('stlouis').notes.find((x) => x.bend); assert.equal(bendAt(n, 0), 0); assert.ok(near(bendAt(n, n.bend.at(-1)[0]), n.bend.at(-1)[1], 0.01)); for (let t = 0; t < n.long; t += 0.005) { const c = bendAt(n, t); assert.ok(c >= 0 && c <= 2); } const v = song('moonlight').notes.find((x) => x.vib && !x.bend); let top = 0; for (let t = 0; t < v.long; t += 0.005) top = Math.max(top, bendAt(v, t)); assert.ok(near(top, v.vib.depth, 0.03));
});
test('the solo\'s events: in order, one stroke for each struck string, every string let go', () => {
  for (const s of all) {
    const list = soloEvents(s); list.forEach((x, i) => assert.ok(!i || x.at >= list[i - 1].at)); const plucks = list.filter((x) => x.e.t === 'pluck').length, want = s.notes.reduce((sum, n) => sum + (n.how === 'pick' ? 1 : 0) + (n.also ? n.also.length : 0), 0); assert.equal(plucks, want);
    const held = Array(6).fill(false); for (const { e } of list) { if (e.t === 'pluck') held[e.s] = true; if (e.t === 'damp') held[e.s] = false; if (e.t === 'fret') assert.ok(held[e.s], `${s.key}: a slur on a silent string`); } assert.ok(held.every((h) => !h));
  }
  const n = song('mountain').notes[0]; assert.equal(noteEvents(n).find((x) => x.e.t === 'pluck').at, 0);
});
for (const key of KEYS) test(`${key}: a pitch meter that does not know the notes hears them`, () => { const s = song(key), w = dry(s), list = readNotes(s, mono(w), w.rate, 0.05), good = list.filter((o) => o.off !== null && Math.abs(o.off) < 35); assert.ok(list.length > 0.75 * s.notes.filter((n) => !n.also).length); assert.ok(good.length >= 0.985 * list.length, `${good.length} of ${list.length}`); });
