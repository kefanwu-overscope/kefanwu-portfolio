// node --test tools/play-tests/hall-export.test.mjs   the packed files of the hall: complete, within the budgets, nothing out of place
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { read } from '../studio-play-20270119/hall/web/phone.mjs'; import { limitsOf } from '../../play/20270204/hall/hall-quality.js'; import { tooHeavy } from '../../play/20270204/hall/hall-manifest.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), hall = path.join(root, 'assets/play/20270204/hall'), OLD = '../../20270122/hall/', M = JSON.parse(fs.readFileSync(path.join(hall, 'manifest.json'), 'utf8')), layout = JSON.parse(fs.readFileSync(path.join(root, 'tools/studio-play-20270119/hall/layout.json'), 'utf8'));
const size = (f) => fs.statSync(path.join(hall, f)).size, ZONE = Object.fromEntries(M.zones.map((z) => [z.id, z])), NEAR = ['racing', 'showpiece', 'center'], SLIM = M.zones.flatMap((z) => [z, z.far, ...(z.loose || [])].filter(Boolean)), LOOSE = M.zones.flatMap((z) => (z.loose || []).map((l) => ({ ...l, zone: z.id }))), bare = (z) => z.bare || { file: z.file, bytes: z.bytes }, light = (z) => z.far.bare || z.far;
const head = (f) => { const b = zlib.gunzipSync(fs.readFileSync(path.join(hall, f))), n = b.readUInt32LE(12); assert.equal(b.toString('latin1', 0, 4), 'glTF', f); assert.equal(b.readUInt32LE(8), b.length, f); return { json: JSON.parse(b.toString('utf8', 20, 20 + n)), data: b.subarray(28 + n) }; };
const triangles = (g) => g.nodes.filter((n) => n.mesh !== undefined).reduce((s, n) => s + g.meshes[n.mesh].primitives.reduce((q, p) => q + g.accessors[p.indices].count / 3, 0), 0); // as drawn: a wheel used four times counts four times

// a model file as it lies, packed or not: its boxes in the file's own units, and the share of its surface whose normals stand more than 40 degrees off the face
function readModel(src) {
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(root, src))), whole = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), n = raw.readUInt32LE(12), g = JSON.parse(raw.toString('utf8', 20, 20 + n));
  for (const [index, one, width] of g.asset.extras?.packed || []) { const { byteOffset = 0, byteLength } = g.bufferViews[index], from = raw.subarray(28 + n + byteOffset), count = byteLength / one, rows = count / width, to = new (one === 2 ? Uint16Array : Uint8Array)(whole, 28 + n + byteOffset, count); for (let c = 0; c < width; c++) for (let r = 0, i = c * rows, last = 0; r < rows; r++, i++) { const z = one === 2 ? from[i] | (from[i + count] << 8) : from[i]; last += (z >>> 1) ^ -(z & 1); to[r * width + c] = last; } }
  const read = (i) => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], K = { 5120: Int8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], wide = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], row = (v.byteStride || wide * K.BYTES_PER_ELEMENT) / K.BYTES_PER_ELEMENT, all = new K(whole, 28 + n + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * row); return (k) => Array.from({ length: wide }, (_, c) => all[k * row + c]); };
  const place = (p) => { const at = read(p.attributes.POSITION), [step, ...lo] = p.extras?.net?.POSITION || [1, 0, 0, 0]; return (k) => at(k).map((x, c) => lo[c] + step * x); };
  return { g, points: (p) => { const at = place(p); return Array.from({ length: g.accessors[p.attributes.POSITION].count }, (_, k) => at(k)); }, box(p) { const { min, max } = g.accessors[p.attributes.POSITION], [step, ...lo] = p.extras?.net?.POSITION || [1, 0, 0, 0]; return min.map((x, c) => [lo[c] + step * x, lo[c] + step * max[c]]); },
    away(p) { const at = place(p), turn = read(p.attributes.NORMAL), I = read(p.indices); let bad = 0, all = 0; for (let t = 0; t < g.accessors[p.indices].count; t += 3) { const v = [0, 1, 2].map((k) => I(t + k)[0]), [a, b, c] = v.map(at), e = b.map((x, k) => x - a[k]), f = c.map((x, k) => x - a[k]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], A = Math.hypot(...N); if (!A) continue; for (const q of v) { const m = turn(q); all += A; if ((m[0] * N[0] + m[1] * N[1] + m[2] * N[2]) / A / (Math.hypot(...m) || 1) < .766) bad += A; } } return all ? bad / all : 0; } };
}

test('every file the manifest names is there, with the bytes it says', () => {
  for (const z of M.zones) { assert.equal(size(z.file), z.bytes, z.file); for (const f of [z.far, z.far?.bare, z.bare, ...(z.loose || [])]) if (f) assert.equal(size(f.file), f.bytes, f.file); if (z.light) for (const [f, b] of [['file', 'bytes'], ['small', 'smallBytes'], ['gain', 'gainBytes']]) assert.equal(size(z.light[f]), z.light[b], z.light[f]); }
  for (const p of Object.values(M.pictures)) { assert.equal(size(p.file), p.bytes, p.file); if (p.small) assert.equal(size(p.small), p.smallBytes, p.small); }
  const HOME = 'assets/play/20270122/hall/', own = Object.values(M.items).flatMap((i) => i.models || []).filter((m) => m.src.startsWith(HOME)); for (const m of own) { const f = OLD + m.src.slice(HOME.length), g = head(f).json; assert.equal(size(f), m.bytes, f); const [half, middle, wheel, spokes] = g.nodes.map((n) => triangles({ ...g, nodes: [n] })); assert.equal(m.finish === 'race-car' ? 2 * half + middle + 4 * (wheel + spokes) : triangles(g), m.triangles, f); }
  const named = new Set(['manifest.json', M.sheen.file, M.sheen.upright, ...own.map((m) => m.src.slice(HOME.length)), ...M.zones.flatMap((z) => [z.file, z.far?.file, z.bare?.file, z.far?.bare?.file, z.phone?.file, z.far?.phone?.file, ...(z.loose || []).map((l) => l.phone?.file), ...(z.loose || []).map((l) => l.file), z.light?.file, z.light?.small, z.light?.gain]), ...Object.values(M.pictures).flatMap((p) => [p.file, p.small]), ...Object.values(M.touch).map((t) => t.file)]), walk = (d) => fs.readdirSync(path.join(hall, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.posix.join(d, e.name)) : [path.posix.join(d, e.name)]);
  assert.deepEqual(walk('').filter((f) => !named.has(f)), [], 'nothing lies about that nobody asks for');
});

test('three real surfaces, small enough; cloth, covering and leather have one row of the palette each, the grain of the decks four', () => {
  assert.deepEqual(Object.keys(M.touch), ['Cloth', 'Cover', 'Leather']); for (const t of Object.values(M.touch)) assert.equal(size(t.file), t.bytes, t.file); assert.ok(Object.values(M.touch).reduce((n, t) => n + t.bytes, 0) < 100000);
  assert.deepEqual(M.palette.map((r) => r.touch).filter(Boolean).sort(), [1, 2, 3, 4, 4, 4, 4]);
});

test('no face has its corners in two places of the map of light', () => { // the thin sides of the wall panels had, and drew what lies between the two: rows of black dashes
  const FULL = { 5120: 127, 5121: 255, 5123: 65535 }, val = (a, i, k) => a.array[i * a.width + k] / (a.accessor.normalized ? FULL[a.accessor.componentType] : 1);
  for (const z of M.zones) for (const { node, name, index, attributes: A } of read(path.join(hall, z.file)).meshes) { if (!A.TEXCOORD_1) continue; const [s] = node.scale, dense = [];
    for (let i = 0; i < index.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = index[i + a], q = index[i + b], long = s * Math.hypot(...[0, 1, 2].map((k) => val(A.POSITION, p, k) - val(A.POSITION, q, k))), away = z.light.size * Math.hypot(...[0, 1].map((k) => val(A.TEXCOORD_1, p, k) - val(A.TEXCOORD_1, q, k))); if (long > .1 && away > 1) dense.push(away / long); }
    dense.sort((a, b) => a - b); if (dense.length) assert.ok(dense.at(-1) < 6 * dense[dense.length >> 1] && dense.at(-1) < 300, `${name}: ${dense.at(-1).toFixed(0)} points a metre, ${dense[dense.length >> 1].toFixed(0)} in the middle`); }
});

test('a phone has its own files: the same drawings of the same size, at most two thirds of the triangles, no finish mixed with another', () => {
  let all = 0, less = 0; for (const { file, phone } of SLIM) {
    assert.equal(size(phone.file), phone.bytes, phone.file); const [a, b] = [file, phone.file].map((f) => read(path.join(hall, f)).meshes), count = (list) => list.reduce((s, m) => s + m.index.length / 3, 0); all += count(a); less += phone.triangles; assert.equal(count(b), phone.triangles, phone.file); assert.deepEqual(b.map((m) => m.name), a.map((m) => m.name), phone.file);
    b.forEach((m, i) => {
      const { POSITION: p, _MAT: row } = m.attributes, from = a[i].attributes; assert.deepEqual(Object.keys(m.attributes), Object.keys(from), m.name); if (row) for (let t = 0; t < m.index.length; t += 3) { const [x, y, z] = [0, 1, 2].map((k) => row.array[m.index[t + k] * row.width]); assert.ok(x === y && y === z, `${phone.file} ${m.name}: triangle ${t / 3}`); }
      for (let k = 0; k < 3; k++) for (const side of ['min', 'max']) { const [here, there] = [m, a[i]].map((x) => x.attributes.POSITION.accessor[side][k] / 65535 * x.node.scale[k] + x.node.translation[k]); assert.ok(Math.abs(here - there) < .03, `${phone.file} ${m.name}: ${side} ${k} is ${here - there} m off`); }
    });
  } assert.ok(less < all * 2 / 3, `${less} of ${all}`);
});

test('the racing cockpits carry the front end: wheels on their plates, forward to the screen, HOT LAP without the right wheel', () => {
  for (const [id, keys] of [['cone-rush', 'front-end,front-end-wheel,seat'], ['hot-lap', 'front-end,seat']]) {
    const it = M.items[id]; assert.equal(it.models.map((m) => m.key).sort().join(), keys, id);
    for (const m of it.models.filter((x) => x.key.startsWith('front-end'))) {
      const { json } = head(m.src.replace('assets/play/20270122/hall/', OLD)), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], e = m.matrix;
      for (const n of json.nodes) if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) { const a = json.accessors[p.attributes.POSITION], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0], f = a.normalized ? { 5122: 32767, 5123: 65535 }[a.componentType] : 1; for (let c = 0; c < 8; c++) { const q = [0, 1, 2].map((k) => (c >> k & 1 ? a.max : a.min)[k] / f * s[k] + t[k]); for (let r = 0; r < 3; r++) { const v = e[r] * q[0] + e[4 + r] * q[1] + e[8 + r] * q[2] + e[12 + r]; lo[r] = Math.min(lo[r], v); hi[r] = Math.max(hi[r], v); } } }
      assert.ok(Math.abs(lo[1] - .142) < .006, `${id} ${m.key} stands at ${lo[1]}`); assert.ok(Math.hypot((lo[0] + hi[0]) / 2 - it.center[0], (lo[2] + hi[2]) / 2 - it.center[2]) < (m.key === 'front-end' ? .6 : 1.6), `${id} ${m.key} is away from its machine`);
    }
  }
});

// The cockpits come from a real car. How its wheels stand is nobody's business: lean and toe in whole degrees, middle on a net of 10 mm, and no names or paths of drawings.
test('privacy: the front wheel stands in whole degrees on a net of 10 mm, no file carries a path or the name of a drawing', () => {
  const tyre = read(path.join(hall, OLD, 'models/front-end-wheel.glb.gz')).meshes.filter((m) => m.name === 'rubber').flatMap(({ node: { scale, translation }, attributes: { POSITION: q } }) => Array.from({ length: q.accessor.count }, (_, i) => [0, 1, 2].map((k) => q.array[i * q.width + k] / (q.accessor.normalized ? 65535 : 1) * scale[k] + translation[k]))); assert.ok(tyre.length > 100);
  const wide = (y, z) => { const n = [Math.sqrt(1 - y * y - z * z), y, z]; let lo = 1e9, hi = -1e9; for (const p of tyre) { const h = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; if (h < lo) lo = h; if (h > hi) hi = h; } return hi - lo; };
  let best = [9, 0, 0]; for (let step = 1, at = [0, 0]; step > .004; step /= 4) { for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { const L = at[0] + a * step, O = at[1] + b * step, d = wide(Math.sin(L * Math.PI / 180), Math.sin(O * Math.PI / 180)); if (d < best[0]) best = [d, L, O]; } at = best.slice(1); }
  for (const x of best.slice(1)) assert.ok(Math.abs(x - Math.round(x)) < .06, 'a wheel stands in whole degrees'); const mid = [0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (const p of tyre) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return 50 * (lo + hi); }); for (const k of [0, 2]) assert.ok(Math.abs(mid[k] - Math.round(mid[k])) < .06, 'the middle of a wheel lies on the net');
  const all = fs.readdirSync(hall, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')); for (const f of all) { const text = f.endsWith('.glb.gz') ? JSON.stringify(head(f).json) : f.endsWith('.json') ? fs.readFileSync(path.join(hall, f), 'utf8') : ''; assert.doesNotMatch(text, /[A-Z]:[\\/]|sldprt|sldasm|solidworks|vault|\bpdm\b|mk8/i, f); }
});

test('every zone: light, far copy, meshes named <item>:<kind>, rows inside the palette', () => {
  const items = new Set([...layout.items.map((i) => i.id), 'room-floor', 'room-walls', 'room-ceiling', 'sign-wide', 'sign-phone']);
  for (const z of M.zones) {
    assert.ok(z.light, z.id + ' has light'); if (z.id !== 'room') assert.ok(z.far, z.id + ' has a far copy');
    const near = [z.file, z.bare?.file, ...(z.loose || []).filter((l) => l.side === 'near').map((l) => l.file)]; for (const f of [...near, z.far?.file, z.far?.bare?.file, ...(z.loose || []).filter((l) => l.side === 'far').map((l) => l.file)].filter(Boolean)) { const { json: g } = head(f); for (const n of g.nodes) { if (n.mesh === undefined) continue; const [item, kind] = n.name.split(':'); assert.ok(items.has(item), `${f}: ${n.name}`); for (const p of g.meshes[n.mesh].primitives) { const a = p.attributes; if (kind === 'paint' || kind === 'model' && near.includes(f)) assert.ok('_MAT' in a, `${f} ${n.name} has rows`); if (near.includes(f) && ['paint', 'print', 'floor'].includes(kind)) assert.ok('TEXCOORD_1' in a, `${f} ${n.name} knows its place in the light map`); if (!near.includes(f) && (!kind || kind === 'model')) assert.ok('COLOR_0' in a, `${f} ${n.name} carries its colour`); } } }
  }
});

// What the door shows: the front zones whole, those behind as light copies, and of the project models those which are in the picture.
const WIDE = ['cone-rush', 'hot-lap', 'full-throttle', 'javelin-air', 'jacket', 'keep-your-cool'], PHONE = ['full-throttle', 'javelin-air', 'jacket'], PAGE = 5.8e5;      // page, three.js and fonts, zipped
const door = (phone) => { const own = new Set(LOOSE.filter((l) => l.side === 'near').map((l) => l.item)), behind = phone ? ['robots', 'pool'] : ['robots', 'pool', 'music', 'workshop'], k = phone ? 'smallBytes' : 'bytes', sign = phone ? 'sign-phone' : 'sign';
  const files = [...['room', sign, ...NEAR].map((z) => phone && ZONE[z].phone || bare(ZONE[z])), ...behind.map((z) => light(ZONE[z])), ...LOOSE.filter((l) => behind.includes(l.zone) && !l.behind || (phone ? PHONE : WIDE).includes(l.item) && (l.side === 'near' || !own.has(l.item)))].map((f) => phone && f.phone || f), lights = ['room', sign, ...NEAR].reduce((s, z) => s + ZONE[z].light[k] + ZONE[z].light.gainBytes, 0), pictures = Object.values(M.pictures).reduce((s, p) => s + (phone && p.smallBytes || p.bytes), 0) * .75;
  return { bytes: files.reduce((s, f) => s + f.bytes, 0) + lights + pictures + zlib.gzipSync(fs.readFileSync(path.join(hall, 'manifest.json'))).length, triangles: files.reduce((s, f) => s + triangles(head(f.file).json), 0) }; };

test('budgets of the first picture: triangles and bytes (the bench, hall-measure.cjs, has the exact ones)', () => {
  const computer = door(false), phone = door(true); console.log(`  computer ${computer.triangles} triangles, ${(computer.bytes / 1e6).toFixed(2)} MB; phone ${phone.triangles}, ${(phone.bytes / 1e6).toFixed(2)} MB; page and three.js ${PAGE / 1e6} MB besides`);
  assert.ok(computer.triangles < 350000 - 60000, 'the floor mirrors some of it once more'); assert.ok(phone.triangles < 200000); assert.ok(computer.bytes < 3.1e6 - PAGE, 'the page finds 0.2 MB less than this sum (room-browser.cjs holds it to 3.0 MB)'); assert.ok(phone.bytes < 2.0e6 - PAGE);
});

// README.md, "What each zone may still weigh": thousands of bytes for a zone's own files, computer and phone.
const MAY = { room: [285, 185], sign: [80, 0], 'sign-phone': [0, 75], entrance: [460, 265], racing: [660, 375], showpiece: [480, 320], center: [590, 355], music: [725, 390], workshop: [680, 350], pool: [490, 295], robots: [1110, 620] };
test('the whole hall, every exhibit seen from close by: 9 MB on a computer, 6 MB on a phone', () => {
  const taken = new Set(), whole = [PAGE + 4e4, PAGE + 4e4]; for (const z of M.zones) { // the walk's own scripts and letters: 0.04 MB more than PAGE
    const own = [0, 0], files = [z, z.far, ...(z.loose || [])].filter(Boolean); for (const f of files) { own[0] += f.bytes; own[1] += (f.phone || f).bytes; } own[0] += z.light.bytes + z.light.gainBytes; own[1] += z.light.smallBytes + z.light.gainBytes;
    for (const f of files) for (const m of head(f.file).json.materials || []) { const p = M.pictures[m.name]; if (!p || taken.has(m.name)) continue; taken.add(m.name); own[0] += p.bytes + (p.small ? p.smallBytes : 0); own[1] += p.small ? p.smallBytes : p.bytes; }
    if (z.id === 'sign') own[1] = 0; if (z.id === 'sign-phone') own[0] = 0; own.forEach((bytes, i) => { assert.ok(bytes <= MAY[z.id][i] * 1e3, `${z.id} ${i ? 'on a phone' : ''}: ${Math.round(bytes / 1e3)} KB of ${MAY[z.id][i]}`); whole[i] += bytes; });
    for (const id of z.items) for (const m of M.items[id]?.models || []) if (!taken.has(m.src)) { taken.add(m.src); [false, true].forEach((phone, i) => { if (!tooHeavy(M.items[id], limitsOf(phone ? 1 : 3, phone))) whole[i] += m.bytes; }); }
  }
  console.log(`  whole hall: computer ${(whole[0] / 1e6).toFixed(2)} MB, phone ${(whole[1] / 1e6).toFixed(2)} MB`); assert.ok(whole[0] < 9e6); assert.ok(whole[1] < 6e6);
});

test('no violet, and light rows know what a mirror sees', () => {
  const four = M.palette.filter((r) => /0\.1, 0\.012, 0\.16|0\.1, 0\.0/.test(r.name)); assert.ok(four.length <= 1, 'one thing only: the number 4 ball of the pool table');
  for (const r of M.palette) { if (four.includes(r)) continue; const [R, G, B] = r.color, top = Math.max(R, G, B); if (top > .02) assert.ok(!(R > .28 * B && B > .6 * top && G < .55 * Math.min(R, B)), `violet: ${r.name} ${r.color}`); if (r.see || r.kind === 'neon') assert.ok(r.see > 0 && r.cast >= 0, r.name); }
});

test('hall versions of the heavy published models: the same parts and finishes, faces that look the same way, and none too heavy for a phone', () => {
  const made = Object.values(M.items).flatMap((i) => i.models || []).filter((m) => m.from && m.finish !== 'race-car'), seen = new Set(made.map((m) => m.key)); assert.deepEqual([...seen].sort(), ['ftc']);
  for (const key of seen) { const m = made.find((x) => x.key === key), a = readModel(m.from), b = readModel(m.src), scale = Math.hypot(...m.matrix.slice(0, 3)); assert.deepEqual(b.g.materials, a.g.materials, key); assert.equal(b.g.meshes.length, a.g.meshes.length); assert.ok(fs.statSync(path.join(root, m.src)).size < .45 * fs.statSync(path.join(root, m.from)).size, key);
    a.g.meshes.forEach((mesh, i) => mesh.primitives.forEach((p, j) => { const q = b.g.meshes[i].primitives[j], [P, S] = [a.box(p), b.box(q)]; assert.deepEqual(Object.keys(q.attributes), Object.keys(p.attributes)); P.forEach((e, k) => e.forEach((x, c) => assert.ok(Math.abs(x - S[k][c]) * scale < .0015, `${key} ${mesh.name} moved by ${1e3 * scale * Math.abs(x - S[k][c])} mm in the hall`))); const { emissiveFactor: glow = [0], extensions } = a.g.materials[p.material]; if (extensions?.KHR_materials_unlit || Math.max(...glow) > 0) return; /* shines by itself */ const was = a.away(p), is = b.away(q); assert.ok(is < was + .22, `${key} ${mesh.name}: ${is.toFixed(2)} of its faces look elsewhere, ${was.toFixed(2)} in the site's file`); })); }
  const heavy = (level, phone) => Object.entries(M.items).filter(([, i]) => i.models?.length && tooHeavy(i, limitsOf(level, phone))).map(([id]) => id).sort(); assert.deepEqual(heavy(3, false), []); assert.deepEqual(heavy(1, true), []);
});
test('models: published files that exist, light around them, own ones in the zone', () => {
  let own = 0; for (const [id, it] of Object.entries(M.items)) { for (const m of it.models || []) { assert.ok(fs.existsSync(path.join(root, m.src)), m.src); assert.equal(m.matrix.length, 16); assert.ok(!/stage1-sources/.test(m.src)); assert.ok(m.ambient?.length === 6 && m.ambient.flat().every((x) => x >= 0 && x < 60), id + ' ambient'); } if (it.own) { own++; assert.ok(it.own.triangles > 3000); } } assert.ok(own >= 3);
});

test('the Mk.7 seat and the FTC robot stand on the decks of their machines, clear of the sides and the back', async () => {
  const { Matrix4, Vector3, Quaternion } = await import('../../vendor/three/0.185.0/build/three.module.js'); let cases = 0; for (const it of layout.items) { const m = M.items[it.id]?.models?.[0]; if (!m || !['hot-seat', 'last-cone-standing'].includes(it.id)) continue; cases++;
    const { g, points } = readModel(m.src), hide = m.hide || [], a = it.turn * Math.PI / 180, [cx, cy] = it.box.center, low = [9, 9], high = [-9, -9], go = (i, above) => { const n = g.nodes[i], own = n.matrix ? new Matrix4().fromArray(n.matrix) : new Matrix4().compose(new Vector3(...(n.translation || [0, 0, 0])), new Quaternion(...(n.rotation || [0, 0, 0, 1])), new Vector3(...(n.scale || [1, 1, 1]))), to = above.clone().multiply(own);
      if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) { if (hide.includes(g.materials[p.material]?.name)) continue; for (const q of points(p)) { const v = new Vector3(...q).applyMatrix4(to), x = v.x - cx, y = -v.z - cy; [Math.cos(a) * x + Math.sin(a) * y, Math.cos(a) * y - Math.sin(a) * x].forEach((e, k) => { low[k] = Math.min(low[k], e); high[k] = Math.max(high[k], e); }); } } for (const c of n.children || []) go(c, to); };
    for (const i of g.scenes[g.scene || 0].nodes) go(i, new Matrix4().fromArray(m.matrix)); assert.ok(low[0] > -1.04 && high[0] < 1.04 && low[1] > -.36 && high[1] < .73, `${it.id}: across ${low[0].toFixed(3)} to ${high[0].toFixed(3)}, deep ${low[1].toFixed(3)} to ${high[1].toFixed(3)}`); }
  assert.equal(cases, 2); assert.equal(M.items['heavy-duty'].own.key, 'aurabot', 'AURA\'s robot is part of its machine');
});

test('ceiling in the floor: two small pictures of its shine, for the wide and the upright sign', () => {
  const s = M.sheen; assert.ok(s.plans >= 2 && s.wide > 8 && s.high > 8 && s.range > 0 && s.eyes.length === 2 && s.box.length === 4 && s.color.length === 3); for (const f of [s.file, s.upright]) assert.ok(size(f) > 1000 && size(f) < 2e4, f);
});

test('no thin tube of light is a violet one, and how plainly a paint mirrors stays within bounds', () => {
  for (const r of M.palette) { if (r.spec !== undefined) assert.ok(r.spec >= 0 && r.spec <= 1, r.name); if (r.see > 0.5) { const [a, b, c] = r.color; assert.ok(!(b < 0.6 * Math.min(a, c)), r.name); } }
});
