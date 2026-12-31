// The guitars' picture, as far as it can be proven without one: how far apart the strings are for a finger, that every place of the neck can be
// brought into the picture and is hit there, four pixels off as well, and that the band of a swinging string has the string's shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../../play/20270204/guitar-map.js';
import { ROW } from '../../play/20270204/guitar-core.js';
import { band } from '../../play/20270204/guitar-strings.js';
import * as V from '../../play/20270204/guitar-view.js';

// The free part of the picture as the frame leaves it (measured in the browser with the play open).
const SCREENS = {
  'a desktop': { width: 1440, height: 900, touch: false, rect: { width: 1440, height: 625 } }, 'a small laptop': { width: 1280, height: 720, touch: false, rect: { width: 1280, height: 480 } },
  'a phone': { width: 390, height: 844, touch: true, rect: { width: 390, height: 427 } }, 'a small phone': { width: 360, height: 640, touch: true, rect: { width: 360, height: 277 } }, 'the smallest phone': { width: 320, height: 568, touch: true, rect: { width: 320, height: 207 } },
  'a phone on its side': { width: 844, height: 390, touch: true, rect: { width: 724, height: 212 } }, 'a tablet': { width: 768, height: 1024, touch: true, rect: { width: 768, height: 555 } },
};
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => a.map((v) => v / Math.hypot(...a));
// What a finger on a pixel hits: the line of sight, in the guitar's own frame (the play does the same through its camera).
const hit = (g, view, screen, [x, y]) => { const way = unit(sub(view.position, view.target)), right = unit(cross(view.up, way)), up = cross(way, right), f = V.focal(view.fov, screen.height), ray = [0, 1, 2].map((i) => right[i] * x / f - up[i] * y / f - way[i]); return M.locate(g, M.sight(g, V.fromWorld(g, view.position), [ray[0], ray[1], ray[2]])); };
const inside = (screen, [x, y]) => Math.abs(x) < screen.rect.width / 2 && Math.abs(y) < screen.rect.height / 2;

for (const key of ['telecaster', 'education']) {
  const g = M.guitar(key), place = (view, screen, string, fret) => V.pixel(view, screen.height, V.toWorld(g, M.fingerPoint(g, string, fret)));
  test(`${key}: on every screen each of the 138 places can be brought into the picture, and is hit there and up to 4 pixels beside it`, () => {
    for (const [name, screen] of Object.entries(SCREENS)) {
      const big = V.roomy(g, screen), views = big ? [V.home(g, screen)] : (({ at }) => Array.from({ length: 41 }, (unused, i) => at(i / 40)))(V.travel(g, screen));
      for (let string = 0; string < M.STRINGS; string++) for (let fret = 0; fret <= M.FRETS; fret++) {
        const seen = views.map((view) => [view, place(view, screen, string, fret)]).filter(([, p]) => inside(screen, p)); assert.ok(seen.length, `${name}: string ${string}, fret ${fret} is never seen`);
        // in the view that has it nearest the middle; the last frets are narrower than eight pixels on a mouse's screen, there the middle is enough
        const [view, p] = seen.reduce((a, b) => (Math.abs(a[1][1]) + Math.abs(a[1][0]) < Math.abs(b[1][1]) + Math.abs(b[1][0]) ? a : b)), off = big ? 2 : 4;
        for (let i = -1; i < 8; i++) { const at = i < 0 ? p : [p[0] + off * Math.cos(i * Math.PI / 4), p[1] + off * Math.sin(i * Math.PI / 4)], got = hit(g, view, screen, at); assert.deepEqual([got?.string, got?.fret], [string, fret], `${name}: ${string}/${fret}, ${i}`); }
      }
    }
  });
  test(`${key}: strings lie far enough apart for a thumb, and the first notes of the row are in the first picture`, () => {
    // pixels between two strings at the nut, where they are closest, and the last fret of the first picture: what the screens give, not less
    const least = { 'a desktop': [25, 22], 'a small laptop': [23.5, 22], 'a phone': [28, 3], 'a small phone': [26, 2], 'the smallest phone': [26, 1], 'a phone on its side': [27, 3], 'a tablet': [38, 3] };
    for (const [name, screen] of Object.entries(SCREENS)) { const view = V.play(g, screen, 0), gap = V.gapPixels(g, view, screen), [first, last] = V.shown(g, view, screen); assert.equal(first, 0, name); assert.ok(gap >= least[name][0] && last >= least[name][1], `${name}: ${gap} pixels, to fret ${last}`); }
    assert.ok(V.roomy(g, SCREENS['a desktop']) && V.roomy(g, SCREENS['a small laptop'])); for (const name of ['a phone', 'a tablet', 'a small phone']) assert.equal(V.roomy(g, SCREENS[name]), false, name);
  });
  test(`${key}: following the lights, every lit note stands in the picture without moving along the neck`, () => {
    // the free part of the picture with the row of notes in place of the chord keys, as measured
    const free = { 'a desktop': [1440, 625], 'a small laptop': [1280, 480], 'a phone': [390, 530], 'a small phone': [360, 372], 'the smallest phone': [320, 300], 'a phone on its side': [844, 224], 'a tablet': [768, 658] };
    for (const [name, [width, height]] of Object.entries(free)) { const screen = { ...SCREENS[name], rect: { width, height } }, view = V.play(g, screen, 0); for (const [string, fret] of ROW) assert.ok(inside(screen, place(view, screen, string, fret)), `${name}: string ${string}, fret ${fret}`); }
  });
  test(`${key}: the camera goes along the neck without a jump`, () => {
    for (const screen of Object.values(SCREENS)) { const { at } = V.travel(g, screen); let last = null; for (let look = 0; look <= 2.0001; look += 0.01) { const v = at(look); if (last) assert.ok(Math.hypot(...sub(v.position, last.position)) < 0.03, `at ${look}`); assert.ok(v.position.every(Number.isFinite)); last = v; } }
  });
}
test('the band of a swinging string is shut at the fret and at the saddle, stands still beyond the finger, and is widest where the string swings most', () => {
  const g = M.guitar('telecaster'), n = M.SHAPE_POINTS, still = new Float32Array(3 * n), more = new Float32Array(n), less = new Float32Array(n), scratch = new Float32Array(3 * n);
  for (const fret of [0, 5, 12]) for (const corner of [0, 1]) { const shape = { fret, press: fret ? 1 : 0, bend: 0, swing: 0.006, pluck: 0.17, corner }; M.stringShape(g, 2, { ...shape, swing: 0, aside: true }, still); band(g, 2, shape, still, more, less, scratch);
    let widest = 0; for (let i = 0; i < n; i++) { const u = M.uAt(g, still[3 * i]); if (more[i] > more[widest]) widest = i; if (u > M.share(fret) + 0.003) assert.ok(more[i] < 1e-5 && less[i] < 1e-5, `fret ${fret}: moves beyond the finger at ${u}`); }
const top = (list) => { let w = 0; for (let i = 0; i < n; i++) if (list[i] > list[w]) w = i; return M.uAt(g, still[3 * w]) / M.share(fret); }, [one, other] = [top(more), top(less)]; assert.ok(more[0] < 1e-6 && Math.abs(more[widest] - 0.006) < 0.0005, `${more[widest]}`);
    // at first the string runs between two mirrored corners, one of them at the pluck; later in one even arch
    if (corner) assert.ok(Math.abs(one - 0.17 / M.share(fret)) < 0.03 && Math.abs(one + other - 1) < 0.05, `fret ${fret}: corners at ${one} and ${other}`); else assert.ok(Math.abs(one - 0.5) < 0.03 && Math.abs(other - 0.5) < 0.03, `fret ${fret}: widest at ${one}`); }
});

test('the near view of the start and of the result: a whole camera for each guitar on every window, nearer than the view of the neck is far, turned to the body', () => {
  for (const g of Object.values(M.GUITARS)) for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [390, 844], [360, 640], [844, 390]]) for (const end of [false, true]) {
    const v = V.cover(g, { width, height }, end); for (const x of [...v.target, ...v.position, ...v.up, v.fov]) assert.ok(Number.isFinite(x)); assert.ok(Math.abs(Math.hypot(...v.up) - 1) < 1e-9); assert.ok(v.position[1] > 0.3 && v.position[1] < (width === 360 && !end ? 5.5 : 4), `${g.key} ${width}: ${v.position[1]}`); assert.ok(Math.abs(v.target[0]) < (width === 360 && !end ? 0.45 : 0.4) && Math.abs(v.target[2]) < 0.4); // (a short phone: farther, and moved to the right)
  }
});

test('on a short upright phone the guitar of the start screen stands clear of the sentence below it; a tall one is as it was', () => {
  for (const g of Object.values(M.GUITARS)) { const lowest = (width, height) => Math.max(...[g.controls.tone, g.controls.volume, g.controls.lever].map((p) => V.pixel(V.cover(g, { width, height }), height, V.toWorld(g, p))[1]));
    for (const [width, height] of [[360, 640], [375, 667]]) assert.ok(lowest(width, height) < 4, `${g.key} ${width}x${height}: ${lowest(width, height)}`); assert.ok(lowest(390, 844) > 20, `${g.key}: ${lowest(390, 844)}`); }
});
