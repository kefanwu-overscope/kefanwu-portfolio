// The hall's music: its score, its files, their sizes. (What it sounds like through the player: tools/studio-play-20270119/music/hall/browser.cjs)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { read, score, check } from '../studio-play-20270119/music/hall/read.mjs'; import { createClock, wanted } from '../../play/20270204/music.js';
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), A = path.join(ROOT, 'assets/play/20270129/hall-music'), list = (set) => JSON.parse(fs.readFileSync(path.join(A, `${set}.json`), 'utf8'));
test('the score: no tone against its chord, no two bars alike, longer than 150 seconds', () => {
  const p = read(), bars = Array.from({ length: p.bars }, () => []); assert.equal(check(read({ ending: true })).clash.length, 0); // (with the end: the last C# leads to the D the loop begins with)
  assert.ok(p.round * score.beat / 48000 >= 150); assert.equal(p.round * score.beat % 160, 0);
  for (const one of [...p.parts, ...p.drums]) for (const n of one.notes) bars[Math.floor(n.beat / 4)].push([one.name || one.drum, +(n.beat % 4).toFixed(3), n.midi ?? '', n.beats ?? '', n.midi === undefined ? n.v : ''].join(' ')); const seen = bars.map((b) => b.sort().join('|')); assert.equal(new Set(seen).size, p.bars);
});
test('the files: every frame stands for itself, both layers are as long, and small enough', () => {
  for (const [set, most] of [['hall', 1.9e6], ['hall-small', 1.1e6]]) {
    const l = list(set); assert.equal(l.length, read().round * score.beat); assert.deepEqual(Object.keys(l.layers), ['base', 'open']); let all = fs.statSync(path.join(A, `${set}.json`)).size;
    for (const { file, bytes, frame } of Object.values(l.layers)) { const b = fs.readFileSync(path.join(A, file)); all += b.length; assert.equal(b.length, bytes); assert.equal(b.length % frame, 0); assert.ok(b.length / frame * 1152 >= l.start + l.length + 0.4 * 48000); for (let i = 0; i < b.length; i += frame) assert.ok(b[i] === 0xff && (b[i + 1] & 0xfe) === 0xf2 && b[i + 4] === 0, `${file}, frame ${i / frame}`); } assert.ok(all <= most, `${set}: ${all}`);
    for (const rate of [48000, 44100]) { const c = createClock(l, rate); assert.equal(c.beats, 272); assert.equal(c.loop, l.length * rate / 48000); }
  }
});
test('near a machine the base alone, walking freely both', () => { const { layers } = list('hall'), at = (heat) => ['base', 'open'].map((n) => +wanted(n, layers[n], { phase: 'running', heat }).toFixed(3)); assert.deepEqual(at(0), [1, 0]); assert.deepEqual(at(1), [1, 1]); });
test('the folder is kept for good by the browser', () => { const rule = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')).headers.find((r) => r.source === '/assets/play/20270129/:path*'); assert.match(rule.headers[0].value, /immutable/); });
