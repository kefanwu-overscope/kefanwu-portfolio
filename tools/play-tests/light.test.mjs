// The shared light in numbers: the film curve, what a grade does, and that every picture the lists name is there and small.
import test from 'node:test'; import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'; import { registerHooks } from 'node:module';
const ROOT = new URL('../../', import.meta.url); registerHooks({ resolve: (name, context, next) => (name === 'three' ? { url: new URL('vendor/three/0.185.0/build/three.module.js', ROOT).href, shortCircuit: true } : name.startsWith('three/addons/') ? { url: new URL(`vendor/three/0.185.0/examples/jsm/${name.slice(13)}`, ROOT).href, shortCircuit: true } : next(name, context)) });
const { film, filmed, lookOf, numberOf, shown } = await import('../../play/20270203/light-film.js'), { SURFACES } = await import('../../play/20270203/light-surface.js'), { PLACES, ROOM } = await import('../../play/20270203/light-hall.js'), { CELLS, SHEET } = await import('../../play/20270203/light-plants.js'), THREE = await import('three');
const grey = (v, look) => shown(filmed([v, v, v], look))[1];

test('white lands at 243, black stays black, the middle rises evenly', () => {
  for (const white of [0.6, 1, 1.9, 3.4]) assert.ok(Math.abs(grey(white, { white }) - 243) <= 1, `white ${white}: ${grey(white, { white })}`);
  assert.equal(grey(0, 1), 0); let last = -1; for (let v = 0; v < 6; v += 0.01) { const now = filmed([v, v, v], 1)[1]; assert.ok(now >= last - 1e-9, `falls at ${v}`); last = now; } assert.ok(grey(20, 1) >= 254);
});
test('exposure and grade come back out of the one number', () => {
  for (const look of [{ white: 1.4, warm: 0.05, contrast: 0.15, colour: 0.9 }, { exposure: 0.4, warm: -0.1, contrast: -0.1, colour: 1.2, noViolet: true }, { exposure: 5 }]) { const n = numberOf(look), back = lookOf(n); assert.ok(n === Math.round(n) && n < 2 ** 24 && Math.fround(n) === n); for (const key of ['warm', 'contrast', 'colour']) assert.ok(Math.abs(back[key] - (look[key] ?? (key === 'colour' ? 1 : 0))) < 0.026, key); assert.equal(back.noViolet, !!look.noViolet); if (look.exposure) assert.ok(Math.abs(Math.log2(back.exposure / look.exposure)) < 0.007); }
  assert.equal(numberOf(1.1), 1.1); assert.deepEqual(filmed([0.3, 0.2, 0.1], 1), filmed([0.3, 0.2, 0.1], 1));
});
test('a warm film warms grey and leaves its brightness; contrast leaves black and white; no colour is grey', () => {
  const warm = filmed([0.3, 0.3, 0.3], { exposure: 1, warm: 0.1 }), plain = filmed([0.3, 0.3, 0.3], { exposure: 1 }), light = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; assert.ok(warm[0] > warm[1] && warm[1] > warm[2]); assert.ok(Math.abs(light(warm) - light(plain)) < 0.012);
  assert.ok(filmed([0.05, 0.05, 0.05], { exposure: 1, contrast: 0.3 })[0] < filmed([0.05, 0.05, 0.05], { exposure: 1 })[0]); assert.ok(filmed([0.7, 0.7, 0.7], { exposure: 1, contrast: 0.3 })[0] > filmed([0.7, 0.7, 0.7], { exposure: 1 })[0]); const none = filmed([0.6, 0.2, 0.1], { exposure: 1, colour: 0 }); assert.ok(Math.max(...none) - Math.min(...none) < 1e-9);
  const violet = filmed([0.4, 0.15, 0.6], { exposure: 1, noViolet: true }); assert.ok(violet[1] > filmed([0.4, 0.15, 0.6], { exposure: 1 })[1] + 0.1);
});
test('the curve goes into its own slot of three.js and leaves the others alone', () => {
  const before = THREE.ShaderChunk.tonemapping_pars_fragment, other = (text) => [text.slice(0, text.search(/vec3 (filmCurve\( vec3|NeutralToneMapping)/)), text.slice(text.indexOf('vec3 CustomToneMapping'))]; const renderer = {}; film(renderer, { white: 1.2 }); const after = THREE.ShaderChunk.tonemapping_pars_fragment; assert.notEqual(after, before); assert.deepEqual(other(after), other(before)); assert.ok(after.includes('vec3 CustomToneMapping( vec3 color ) { return color; }')); film(renderer, 1.1); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, after); assert.equal(renderer.toneMappingExposure, 1.1); assert.equal(renderer.toneMapping, THREE.NeutralToneMapping);
  THREE.ShaderChunk.tonemapping_pars_fragment = before; film(renderer, 1); assert.equal(THREE.ShaderChunk.tonemapping_pars_fragment, after); // (the hall puts the whole text back when it goes)
});
test('every surface, every plant and every place of the hall has its pictures, and nothing else lies there', () => {
  const folder = new URL('assets/play/20270129/', ROOT), size = (name) => { const file = new URL(name, folder); assert.ok(existsSync(file), `${name} is missing`); return statSync(file).size; };
  for (const name of Object.keys(SURFACES)) { assert.ok(size(`surfaces/${name}.webp`) < 360e3, name); assert.ok(size(`surfaces/${name}-half.webp`) < 90e3, `${name}-half`); } for (const name of Object.keys(PLACES)) { assert.ok(size(`hall/${name}.webp`) < 260e3, name); assert.ok(size(`hall/${name}-half.webp`) < 110e3, `${name}-half`); assert.ok(size(`hall/${name}-mirror.webp`) < 60e3, `${name}-mirror`); }
  assert.ok(size('surfaces/track-scuffs.webp') < 130e3 && size('surfaces/track-scuffs-half.webp') < 40e3); assert.ok(size('plants/plants.webp') < 560e3 && size('plants/plants-half.webp') < 160e3 && size('plants/plants-facing.webp') < 30e3); for (const name of CELLS) { const { rect: [x, y, w, h], size: [wide, high] } = SHEET[name]; assert.ok(x >= 0 && y >= 0 && x + w <= 1 && y + h <= 1 && Math.abs((w * 2048 * high) / (h * 1536 * wide) - 1) < 0.01, `${name} is not drawn in its true proportions`); }
  const known = new Set(['track-scuffs.webp', 'track-scuffs-half.webp', 'plants.webp', 'plants-half.webp', 'plants-facing.webp', ...Object.keys(SURFACES).flatMap((n) => [`${n}.webp`, `${n}-half.webp`]), ...Object.keys(PLACES).flatMap((n) => [`${n}.webp`, `${n}-half.webp`, `${n}-mirror.webp`])]); for (const part of ['surfaces/', 'hall/', 'plants/']) for (const file of readdirSync(new URL(part, folder))) assert.ok(known.has(file), `${part}${file} belongs to nothing`);
  assert.ok(readFileSync(new URL('vercel.json', ROOT), 'utf8').includes('"/assets/play/20270129/:path*"'));
});
test('the places are those the pictures were taken from', () => {
  const taken = JSON.parse(readFileSync(new URL('tools/studio-play-20270119/light-hall.json', ROOT), 'utf8')), list = taken.places ?? taken; for (const [name, { eye }] of Object.entries(PLACES)) { const at = (Array.isArray(list) ? list.find((one) => one.name === name) : list[name])?.at; assert.ok(at, name); eye.forEach((v, i) => assert.ok(Math.abs(v - at[i]) < 0.002, `${name}: ${eye} is not ${at}`)); assert.ok(eye.every((v, i) => v > ROOM.low[i] && v < ROOM.high[i]), `${name} stands outside`); }
});
