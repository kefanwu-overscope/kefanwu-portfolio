import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, measure, room } from '../studio-play-20270119/guitar-measure.mjs';
import * as M from '../../play/20270119/guitar-map.js';

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not within ${by} of ${b}`);
const measured = Object.fromEntries(Object.keys(M.GUITARS).map((key) => [key, measure(key)]));

for (const [key, m] of Object.entries(measured)) {
  const g = M.guitar(key);
  test(`${key}: six strings and 22 frets, and the frets stand where equal temperament puts them`, () => {
    assert.equal(m.lines.length, M.STRINGS); assert.equal(m.wires.length, M.FRETS);
    assert.ok(m.line.cents < 0.2, `worst fret ${m.line.cents} cents`); // (the room's file rounds its points; the package is exact)
    assert.ok(m.named.cents < 0.001);
    near(m.line.saddle, g.saddle, 1e-4, 'saddles'); near(m.line.span, g.span, 1e-4, 'span');
    m.wires.forEach((wire, i) => near(wire.x, M.fretX(g, i + 1), 1e-4, `fret ${i + 1}`));
    m.wires.forEach((wire) => near(wire.top, g.fretTop, 1e-4, 'the crown of a wire'));
  });
  test(`${key}: the strings' lines, the pickups and the controls`, () => {
    m.lines.forEach((line, k) => {
      const a = M.stringPoint(g, k, 0), b = M.stringPoint(g, k, 1);
      [1, 2].forEach((i) => { near(line.saddle[i], a[i], 5e-4, `string ${k} at the saddles`); near(line.nut[i], b[i], 5e-4, `string ${k} at the nut`); });
    });
    m.poles.forEach((p, k) => near(M.uAt(g, p[0]), g.pickups.bridge[k], 1e-4, `pole ${k}`));
    g.pickups.neck.forEach((u) => near(m.cover[0] / m.named.span, u, 1e-4, 'neck pickup'));
    for (const [name, part] of [['lever', 'lever'], ['leverTip', 'lever_tip'], ['volume', 'knob_volume'], ['tone', 'knob_tone']]) {
      const at = M.fromPackage(g, m.parts[part].at); [0, 2].forEach((i) => near(at[i], g.controls[name][i], 1e-3, name));
    }
  });
  test(`${key}: the way to the named package and back`, () => {
    const wire = M.toPackage(g, [M.fretX(g, 1), g.fretTop, g.toPackage.z]);
    near(wire[0], m.parts.fret_01.at[0], 1e-4, 'fret 1 along'); near(wire[1], 0, 1e-4, 'its middle'); near(wire[2], m.parts.fret_01.box[2][1], 1e-4, 'its crown');
    const nut = M.toPackage(g, M.stringPoint(g, 0, 1)); assert.ok(nut[1] > 0.04 && nut[1] < m.parts.nut.box[1][1], 'the thick string is on the low side, within the nut');
    const p = [0.3, 0.2, -0.1]; M.fromPackage(g, M.toPackage(g, p)).forEach((v, i) => near(v, p[i], 1e-12, 'back again'));
  });
  test(`${key}: a finger behind any fret of any string finds it`, () => {
    for (let k = 0; k < M.STRINGS; k++) for (let n = 1; n <= M.FRETS; n++) {
      const u0 = M.share(n), u1 = M.share(n - 1);
      for (const part of [0.02, M.FINGER, 0.6, 0.84]) for (const side of [-0.45, 0, 0.45]) {
        const u = u0 + (u1 - u0) * part, p = M.stringPoint(g, k, u); p[2] += side * M.gapAt(g, u);
        const at = M.locate(g, p); assert.deepEqual([at.zone, at.string, at.fret], ['neck', k, n], `string ${k} fret ${n} at ${part}, ${side}`);
      }
      const past = u0 - (u0 - M.share(n + 1)) * 0.1; // just past the wire
      assert.equal(M.locate(g, M.stringPoint(g, k, past)).fret, n);
      const f = M.locate(g, M.fingerPoint(g, k, n)); assert.deepEqual([f.string, f.fret], [k, n]);
    }
  });
  test(`${key}: over the nut, over the body, beside the strings`, () => {
    assert.equal(M.locate(g, M.stringPoint(g, 2, 1.03)).zone, 'open'); assert.equal(M.locate(g, M.stringPoint(g, 2, 1.03)).string, 2);
    const pick = M.locate(g, M.stringPoint(g, 4, 0.1)); assert.equal(pick.zone, 'pick'); near(pick.pluck, 0.1, 1e-9, 'pluck');
    for (const [k, by] of [[0, -1], [5, 1]]) { const p = M.stringPoint(g, k, 0.7); p[2] += by * M.gapAt(g, 0.7); assert.equal(M.locate(g, p).zone, 'off'); }
    assert.equal(M.locate(g, M.stringPoint(g, 0, 1.2)).zone, 'off');
  });
  test(`${key}: a line of sight meets the strings`, () => {
    const p = M.stringPoint(g, 3, 0.62), from = [p[0] + 0.4, 1.3, p[2] - 0.2], hit = M.sight(g, from, p.map((v, i) => v - from[i]));
    hit.forEach((v, i) => near(v, p[i], 1e-9, 'hit')); assert.equal(M.sight(g, from, [0, 1, 0]), null);
  });
  test(`${key}: the drawn string starts at the saddles, crosses the wire, is pressed behind it and ends at the nut`, () => {
    for (const fret of [0, 1, 5, 12, 22]) for (const string of [0, 5]) {
      const line = M.stringShape(g, string, { fret, bend: 0.5 }), n = line.length / 3, at = (i) => [line[3 * i], line[3 * i + 1], line[3 * i + 2]];
      const a = M.stringPoint(g, string, 0), b = M.stringPoint(g, string, 1); at(0).forEach((v, i) => near(v, a[i], 1e-6, 'start')); at(n - 1).forEach((v, i) => near(v, b[i], 1e-6, 'end'));
      for (let i = 1; i < n; i++) assert.ok(line[3 * i] > line[3 * i - 3], 'runs one way');
      if (fret) { const low = Math.min(...Array.from({ length: n }, (u, i) => line[3 * i + 1])); assert.ok(low < g.fretTop && low > g.boardTop, 'pressed between the wire\'s crown and the board'); }
      for (let i = 0; i < n; i++) if (fret && line[3 * i] <= M.fretX(g, fret)) assert.ok(line[3 * i + 1] > g.fretTop, 'clear of the wires it swings over');
    }
  });
}
test('the finger places lie clear of every border: rounding cannot turn a light into its neighbour', () => {
  for (const g of Object.values(M.GUITARS)) for (let s = 0; s < 6; s++) for (let n = 0; n <= 22; n++) for (const push of [-1, 1]) {
    const p = M.stringPoint(g, s, M.fingerU(n)), room = 0.1 * (n ? M.fretX(g, n - 1) - M.fretX(g, n) : M.fretX(g, 0) - M.fretX(g, 1)), q = M.locate(g, [p[0] + push * room, p[1], p[2] + push * 0.2 * M.gapAt(g, 1)]);
    assert.deepEqual([q.string, q.fret, q.zone], [s, n, n ? 'neck' : 'open'], `string ${s} fret ${n}`);
  }
});
test('the room\'s own strings are too coarse to move: one mesh, long thin triangles', () => {
  for (const key of Object.keys(M.GUITARS)) { const s = room(key).pieces('Strings'); assert.equal(s.pieces.length, 6); assert.ok(Math.max(...s.pieces.map((p) => p.length)) < 100); assert.equal(measured[key].points.string_1, 276); }
});
test('the phone view: a hand\'s four frets, strings 36 px apart, and the last frets still wide enough to hit', () => {
  const g = M.guitar('telecaster'), low = M.neckView(g, { height: 484 });
  assert.ok(low.frets >= 4 && low.width < 300, JSON.stringify(low)); assert.ok(M.neckView(g, { height: 392 }).whole >= 3);
  const high = M.neckView(g, { height: 392, first: 12 }); assert.ok(high.shortest >= 40, `fret ${high.shortest} px`);
});
test('nothing in this play\'s files states a length of the string', () => {
  for (const dir of ['play/20270119', 'tools/studio-play-20270119', 'tools/play-tests']) for (const f of fs.readdirSync(path.join(ROOT, dir)).filter((n) => n.startsWith('guitar'))) {
    const text = fs.readFileSync(path.join(ROOT, dir, f), 'utf8'), a = [6, 4, 7].join(''), b = [25, 5].join('.'); assert.ok(!text.includes(a) && !text.includes(b), f);
    assert.ok(!/[\u3000-\u9fff\uff00-\uffef]/.test(text), `${f}: only English`);
  }
});
