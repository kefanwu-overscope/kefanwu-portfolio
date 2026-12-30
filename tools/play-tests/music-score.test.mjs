// The studio's score reader: bars of four, three and six beats, and chords that say how long they last. node --test tools/play-tests/music-score.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { line, read, steps } from '../studio-play-20270119/music/score.mjs';

const score = (more) => ({ key: 'x', beat: 100, sections: [['a', 2]], chords: { a: 'C | G' }, parts: [], drums: {}, ends: {}, ...more });
test('a bar has four beats, or as many as the score says', () => {
  const four = read(score({ parts: [{ name: 'p', layer: 'base', notes: { a: 'C4:4 | G4:2 A4' } }], drums: { base: { kick: { a: '8...8...8...8...|8.......' } } } })); assert.equal(four.round, 8); assert.deepEqual(four.parts[0].notes.map((n) => [n.beat, n.beats]), [[0, 4], [4, 2], [6, 2]]); assert.deepEqual(four.drums[0].notes.map((n) => n.beat), [0, 1, 2, 3, 4]);
  const three = read(score({ bar: 3, parts: [{ name: 'p', layer: 'base', notes: { a: 'C4:3 | G4:1 A4 B4' } }], drums: { base: { boot: { a: '8...4...4...|8..4..' } } } })); assert.equal(three.round, 6); assert.deepEqual(three.parts[0].notes.map((n) => n.beat), [0, 3, 4, 5]); assert.deepEqual(three.drums[0].notes.map((n) => n.beat), [0, 1, 2, 3, 4.5]); assert.deepEqual(three.chords.map((c) => [c.beat, c.beats]), [[0, 3], [3, 3]]);
  const six = read(score({ bar: 6, chords: { a: 'C G | C:4 G:2' }, drums: { base: { hands: { a: '...8..|..4..4..4..4' } } } })); assert.equal(six.round, 12); assert.deepEqual(six.chords.map((c) => [c.beat, c.beats, c.text]), [[0, 3, 'C'], [3, 3, 'G'], [6, 4, 'C'], [10, 2, 'G']]); assert.deepEqual(six.drums[0].notes.map((n) => n.beat), [3, 7, 8.5, 10, 11.5]);
});
test('what does not fill its bar is refused', () => { assert.throws(() => line('C4:4', 3), /4 beats/); assert.throws(() => steps('8....', '', 3)); assert.throws(() => read(score({ bar: 3, chords: { a: 'C:2 | G' } })), /beats of chords/); });
