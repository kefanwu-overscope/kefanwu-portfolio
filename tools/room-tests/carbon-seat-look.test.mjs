// carbon-seat-20261223: the carbon seat's own packages (one smooth shell with a real weave and its twenty layers; the mould, cloth, laminate,
// offcuts, bag and brush of the making). tools/carbon-seat-20261223/check.py sweeps the parts; these tests hold the files, the frame
// they are drawn in and the reader of the stored poses. They hold whether or not the site has been switched to the package.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import { keyShares, readStoredPoses } from '../../stored-poses-20261223.js';

const root = new URL('../../', import.meta.url), folder = 'assets/studio-motion/carbon-seat-20261223/';
const bytes = (f) => readFileSync(new URL(f, root)), text = (f) => bytes(f).toString('utf8').replace(/\r\n/g, '\n'), json = (f) => JSON.parse(text(f));
const files = readdirSync(new URL(folder, root)), named = (start) => files.filter((f) => f.startsWith(start) && f.endsWith('.json'));
const seat = json(folder + named('manifest.')[0]), own = readFileSync(new URL('project-model-tour-carbonSeat-rig-20261223.js', root), 'utf8').match(/carbon-seat-20261223\/(making\.[0-9a-f]{16}\.json)/)[1], making = json(folder + own), before = json(folder + 'making.bb484d7de523afdc.json'), published = json('assets/studio-motion/carbonSeat/manifest.0bf7f9454f6e0f98.json');
const group = (manifest, name) => manifest.nodes.filter((n) => n.group === name);

test('Two manifests, and every file is named by its own content', () => {
  // (and the making as published on 2026-12-24, its cloth still falling: a page that was open then may ask for it)
  assert.equal(named('manifest.').length, 1); assert.deepEqual(named('making.').sort(), [own, 'making.bb484d7de523afdc.json'].sort());
  for (const f of files) { const [, hash] = f.match(/\.([0-9a-f]{16})\./) || []; assert.equal(createHash('sha256').update(bytes(folder + f)).digest('hex').slice(0, 16), hash, f); }
  const used = new Set([seat, making, before].flatMap((m) => [...Object.values(m.buffers), ...(m.storedPoses ? [m.storedPoses] : [])].map((b) => b.url)));
  assert.deepEqual(files.filter((f) => f.endsWith('.gz')).sort(), [...used].sort());
  for (const m of [seat, making]) for (const b of [...Object.values(m.buffers), ...(m.storedPoses ? [m.storedPoses] : [])]) { const raw = bytes(folder + b.url); assert.equal(raw.length, b.compressedBytes); assert.equal(createHash('sha256').update(raw).digest('hex'), b.sha256); assert.equal(gunzipSync(raw).length, b.byteLength); }
  // the seat takes the place of the published one; the making is what a tour adds, after it has started
  const weight = (name, m) => files.filter((f) => (f.startsWith(name) && (name !== 'making.' || f === own)) || [...Object.values(m.buffers), ...(m.storedPoses ? [m.storedPoses] : [])].some((b) => b.url === f)).reduce((n, f) => n + bytes(folder + f).length, 0);
  assert.ok(weight('manifest.', seat) < 0.4e6, `seat ${weight('manifest.', seat)}`); assert.ok(weight('making.', making) < 2.5e6, `making ${weight('making.', making)}`);
  assert.ok(seat.nodes.length + making.nodes.length <= 220);
});

test('The shell stands in the published frame: same camera, same bounds, one shell to begin with', () => {
  assert.deepEqual(seat.camera, published.camera); assert.deepEqual(seat.bounds, published.bounds); assert.equal(seat.coordinates, published.coordinates); assert.equal(seat.duration, published.duration);
  assert.deepEqual(seat.nodes.filter((n) => n.visible).map((n) => n.name), ['Shell, lower part', 'Shell, upper part']);
  assert.equal(group(seat, 'layers').length, 20);
  // the twenty layers are one sheet, set back along the release direction by a twentieth of the wall
  assert.equal(new Set(group(seat, 'layers').map((n) => JSON.stringify(n.geometry))).size, 1);
  const unit = making.storedPoses.unitsPerMillimetre, back = group(seat, 'layers').map((n) => Math.hypot(...n.transform.position) / unit);
  back.forEach((d, k) => assert.ok(Math.abs(d - 0.25 * k) < 1e-4, `layer ${k + 1}`));
});

test('The local patches: ten in each package, one after every other layer, with the table the tour reads', async () => {
  const { PATCHES, patchNames } = await import('../../project-model-tour-carbon-patches-20261224.js'), layers = group(seat, 'layers'), laid = group(making, 'laid layers');
  for (const [parts, name, sheets] of [[group(seat, 'patches'), 'Patch', layers], [group(making, 'laid patches'), 'Laid patch', laid]]) {
    assert.deepEqual(parts.map((n) => n.name), patchNames(name === 'Laid patch')); assert.deepEqual(parts.map((n) => n.after), PATCHES.map(({ after }) => after));
    for (const [j, n] of parts.entries()) { assert.equal(n.after, 2 * j + 1); assert.equal(n.visible, false); assert.ok(n.geometry.index.count < 0.2 * sheets[0].geometry.index.count, `${n.name} is small beside a layer`); }
  }
  // each keeps the slot of its kind: the opened ones look like the layers, the laid ones are dry to begin with and frayed
  const slot = (m, n) => m.materials[n.materialIndices[0]]; assert.equal(slot(seat, group(seat, 'patches')[0]), slot(seat, layers[0])); assert.equal(slot(making, group(making, 'laid patches')[0]).finish.twill.dry, true);
  // not one the same as another
  assert.equal(new Set(PATCHES.map(({ middle, turn, outline }) => JSON.stringify([middle, turn, outline]))).size, 10); assert.equal(new Set(PATCHES.map(({ turn }) => turn)).size, 10);
});

test('The making: printed blocks in three colours, filled seams, twenty laid layers, eight offcuts, three pieces of cloth, a bag of two skins and a brush', () => {
  const count = Object.fromEntries([...new Set(making.nodes.map((n) => n.group))].map((g) => [g, group(making, g).length]));
  assert.deepEqual({ ...count, 'mould putty': undefined }, { 'mould blocks': 18, 'mould seams': 1, 'mould putty': undefined, laminate: 1, 'laid layers': 20, 'laid patches': 10, offcuts: 8, 'trim line': 3, brush: 1, cloth: 3, 'bag film': 2 });
  assert.ok(count['mould putty'] >= 14);
  assert.equal(new Set(making.nodes.map((n) => n.name)).size, making.nodes.length);
  for (const name of ['mould blocks', 'offcuts']) {
    const parts = group(making, name).sort((a, b) => a.order - b.order);
    assert.deepEqual(parts.map((n) => n.order), parts.map((_, i) => i + 1));
    for (const n of parts.slice(name === 'offcuts' ? 0 : 1)) assert.ok(Math.abs(Math.hypot(...n.apart) - 1) < 1e-3, n.name);
  }
  // parts that move on their own must not share a material: the inspector joins parts that share one
  const own = [...group(making, 'cloth'), ...group(making, 'bag film')].map((n) => n.materialIndices.join());
  assert.equal(new Set(own).size, own.length);
});

test('Every finish a slot asks for is drawn by a finish file, and the published models ask for none of them', () => {
  const own = text('studio-finishes-carbon-20261223.js'), shared = text('studio-finishes-20261223.js');
  for (const m of [seat, making]) for (const s of m.materials) for (const kind of Object.keys(s.finish || {})) assert.ok(kind === 'film' ? shared.includes('finish.film') : own.includes(`finish.${kind})`), kind);
  assert.match(own, /const KINDS = \['twill', 'plies', 'layers', 'bristles', 'wood', 'creases', 'run'\];/);
});

test('Nothing private or branded in the files: no paths, no addresses, no names of makers', () => {
  for (const f of [folder + named('manifest.')[0], folder + named('making.')[0], ...readdirSync(new URL('tools/carbon-seat-20261223/', root)).filter((f) => /\.(py|md)$/.test(f)).map((f) => 'tools/carbon-seat-20261223/' + f), 'stored-poses-20261223.js', 'studio-finishes-carbon-20261223.js', 'studio-finishes-carbon-patches-20261224.js', 'project-model-tour-carbon-patches-20261224.js']) assert.doesNotMatch(text(f), /[A-Z]:[\\/]|Users[\\/]|@[a-z]+\.|drive\.google|[\u4e00-\u9fff]/, f);
});

const description = making.storedPoses, stored = readStoredPoses(description, new Uint8Array(gunzipSync(bytes(folder + description.url))));
const mesh = (uv) => ({ geometry: { attributes: { uv: { array: Float32Array.from(uv) }, position: { array: new Float32Array(uv.length * 1.5) }, normal: { array: new Float32Array(uv.length * 1.5) } } } });

test('Stored poses: the reader gives the places the generator worked out, and one time always gives the same shape', () => {
  const expected = json('tools/carbon-seat-20261223/source/poses-check.json');
  assert.deepEqual(stored.names.sort(), ['film', 'left', 'main', 'right', 'under']);
  for (const [name, { uv, times, places }] of Object.entries(expected)) {
    const m = mesh(uv.flat()), piece = stored.bind(name, m), p = m.geometry.attributes.position.array, seen = [];
    times.forEach((t, i) => { piece.set(t); seen.push(Float32Array.from(p)); places[i].flat().forEach((x, k) => assert.ok(Math.abs(p[k] / description.unitsPerMillimetre - x) < 0.02, `${name} at ${t} s`)); });
    for (const i of [3, 0, 5, 1, 4, 2, 5, 0]) { piece.set(times[i]); assert.deepEqual(Float32Array.from(p), seen[i], `${name}, asked again for ${times[i]} s`); }
    assert.equal(piece.set(times[0]), false);
    piece.set(-1); const first = Float32Array.from(p); piece.set(0); assert.deepEqual(Float32Array.from(p), first); piece.set(1e3); const last = Float32Array.from(p); piece.set(0); piece.set(piece.duration); assert.deepEqual(Float32Array.from(p), last);
  }
});

test('Stored poses: the shares of the keys always add up to one, and a key is met exactly', () => {
  const times = description.pieces.main.times;
  for (let i = 0; i <= 200; i++) assert.ok(Math.abs([...keyShares(times, times.at(-1) * i / 200).values()].reduce((a, b) => a + b, 0) - 1) < 1e-12);
  times.forEach((t, k) => { const s = keyShares(times, t); assert.ok(Math.abs(s.get(k) - 1) < 1e-9); });
});

test('The cloth is laid on: from the top outwards it goes down once, slowly, and never comes up again, whips or flutters', () => {
  // each piece every 24 mm over its own cloth: how far apart two neighbours stand, how fast a place goes, how far it ever rises again, and where it still moves near the end
  const unit = description.unitsPerMillimetre, up = [0, 0.342, -0.94]; // (off the back of the mold)
  for (const [name, [u0, u1], [v0, v1]] of [['main', [-270, 270], [-40, 900]], ['right', [180, 330], [120, 420]], ['left', [-330, -180], [120, 420]]]) {
    const across = Math.floor((u1 - u0) / 24) + 1, down = Math.floor((v1 - v0) / 24) + 1, uv = Array.from({ length: across * down }, (_, k) => [u0 + 24 * (k % across), v0 + 24 * Math.floor(k / across)]), m = mesh(uv.flat()), sheet = stored.bind(name, m), p = m.geometry.attributes.position.array;
    const gap = (a, b) => Math.hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]) / unit, height = (k) => (p[3 * k] * up[0] + p[3 * k + 1] * up[1] + p[3 * k + 2] * up[2]) / unit; let last = null; const least = uv.map(() => 1e9);
    sheet.set(sheet.duration); const pairs = uv.flatMap((_, k) => [...((k + 1) % across ? [[k, k + 1]] : []), ...(k + across < uv.length ? [[k, k + across]] : [])]).filter(([a, b]) => gap(a, b) < 28); // (a side is more than one piece: not from one to the other)
    let wide = 0, fast = 0, rises = 0;
    for (let t = 0; t <= sheet.duration + 0.019; t += 0.02) {
      sheet.set(t);
      uv.forEach((_, k) => { if (last) fast = Math.max(fast, Math.hypot(p[3 * k] - last[3 * k], p[3 * k + 1] - last[3 * k + 1], p[3 * k + 2] - last[3 * k + 2]) / unit / 0.02); const h = height(k); rises = Math.max(rises, h - least[k]); least[k] = Math.min(least[k], h); });
      for (const [a, b] of pairs) wide = Math.max(wide, gap(a, b)); last = Float32Array.from(p);
    }
    assert.ok(wide < 40, `${name}: drawn out to ${wide.toFixed(0)} mm from 24`); assert.ok(fast < 420, `${name}: ${fast.toFixed(0)} mm/s`); assert.ok(rises < 6, `${name}: rises again by ${rises.toFixed(1)} mm`);
  }
});

test("The film's folds: a small relief over the film's own outline, one for both skins", () => {
  const { data, width, height, low, step, unit } = stored.relief('film'), most = data.reduce((a, b) => Math.max(a, b), 0) * unit;
  assert.equal(data.length, width * height); assert.ok(most > 2 && most < 6); assert.ok(low[0] < -500 && low[0] + step * width > 500);
  assert.deepEqual(description.pieces.film.relief, description.pieces.under.relief);
});

test('The bag keeps its folds: at rest the free film is no smooth skirt, and it is one sheet over one', () => {
  // along lines beside the part, 30 mm apart from point to point: how far the film leaves the straight way between its neighbours
  const line = (u) => Array.from({ length: 34 }, (_, k) => [u, -40 + 30 * k]), uv = [...line(-560), ...line(-600), ...line(560), ...line(600)], m = mesh(uv.flat()), film = stored.bind('film', m), p = m.geometry.attributes.position.array;
  film.set(1e3); let turns = 0, most = 0;
  for (let i = 1; i < uv.length - 1; i++) { if (uv[i - 1][0] !== uv[i + 1][0]) continue; const off = Math.hypot(...[0, 1, 2].map((c) => p[3 * i + c] - 0.5 * (p[3 * i - 3 + c] + p[3 * i + 3 + c]))) / description.unitsPerMillimetre; turns += off > 1.5; most = Math.max(most, off); }
  assert.ok(turns > 25 && most > 4, `${turns} places, ${most.toFixed(1)} mm`);
});

test('Dry cloth is one even black: nothing slower than its weave is drawn on it', () => {
  assert.match(text('studio-finishes-carbon-20261223.js'), /float twillSlow = 0\.8 \* \(1\.0 - twillIs\.x\) \*/);
});

test('The bag is closed: the two skins share one outline and lie edge to edge once the rims have met', () => {
  const rim = [[680, 500], [680, 0], [300, -240], [0, -240], [-680, 300], [-680, 900], [-200, 1215], [300, 1215]], over = mesh(rim.flat()), below = mesh(rim.flat()), a = stored.bind('film', over), b = stored.bind('under', below);
  const apart = (t) => { a.set(t); b.set(t); return rim.map((_, k) => Math.hypot(...[0, 1, 2].map((c) => over.geometry.attributes.position.array[3 * k + c] - below.geometry.attributes.position.array[3 * k + c])) / description.unitsPerMillimetre); };
  assert.ok(Math.min(...apart(0)) > 60);
  for (const t of [2, 2.6, 3.2, 4, 9]) apart(t).forEach((d, k) => assert.ok(d < 4, `${rim[k]} at ${t} s: ${d.toFixed(2)} mm`));
});
