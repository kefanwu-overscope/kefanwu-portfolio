// steel-20261216: the steering parts the owner machined and welded (the three steering shafts, the four splined
// inserts, both bearing cages and the two welded rack-mount plates) read as matte steel everywhere outside the tour:
// one new material slot in a new source manifest (same geometry and motion buffers), the room exhibit re-exported from
// it (same triangles), the frames and covers re-rendered from it (tools/room-tests/card-motion.test.mjs checks the frame
// manifests). Values are an agent decision; see the source manifest's materialSlotReview.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';

const root = new URL('../../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
const bytes = (f) => readFileSync(new URL(f, root));
const json = (f) => JSON.parse(read(f));
const sha = (b) => createHash('sha256').update(b).digest('hex');
const MATTE = ['mat_steel_part_7', 'mat_steel_part_8', 'mat_steel_part_9', 'mat_steel_part_10', 'mat_steel_part_11', 'mat_steel_part_12',
  'mat_steel_part_13', 'mat_steel_part_14', 'mat_steel_part_15', 'mat_steel_part_16', 'mat_steel_part_17'];

// (2026-12-23: the index now points at steering-assembly-20261223, this source with parts added; steering-assembly.test.mjs
// checks that every node and slot below is kept in it)
test('The matte-steel source: only the material slots differ from the one before it', () => {
  const entry = { manifest: 'steering-steel-20261216/manifest.7c7af81339ed349c.json', sha256: '7c7af81339ed349c685c39eedccf8fd67f54d84d7d2922bae8e7921b6b52fc97' };
  const raw = bytes(`assets/studio-motion/${entry.manifest}`);
  assert.equal(sha(raw), entry.sha256);
  const next = JSON.parse(raw.toString('utf8')), base = json('assets/studio-motion/steering/manifest.58205faed00ee856.json');
  assert.deepEqual(next.materials.slice(0, 3), base.materials);
  assert.deepEqual({ ...next.materials[3], name: undefined, baseColor: undefined, metalness: undefined, roughness: undefined },
    { ...base.materials[2], name: undefined, baseColor: undefined, metalness: undefined, roughness: undefined });
  // Revision 2: sRGB #888d93, a slight cool bias at the luminance of the withdrawn neutral #8c8c8c.
  const toLinear = (h) => ((h / 255 + 0.055) / 1.055) ** 2.4, linear = [0x88, 0x8d, 0x93].map(toLinear);
  const slot = next.materials[3];
  assert.equal(slot.name, 'Matte machined steel');
  slot.baseColor.slice(0, 3).forEach((c, i) => assert.ok(Math.abs(c - linear[i]) < 1e-12));
  const Y = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  assert.ok(Math.abs(Y(slot.baseColor) / Y([0x8c, 0x8c, 0x8c].map(toLinear)) - 1) < 0.01, 'same luminance as the neutral grey');
  assert.ok(slot.baseColor[2] > slot.baseColor[1] && slot.baseColor[1] > slot.baseColor[0], 'cool bias');
  assert.equal(slot.metalness, 0.85); assert.equal(slot.roughness, 0.55); assert.equal(slot.clearcoat, 0);
  assert.equal(next.nodes.length, base.nodes.length);
  next.nodes.forEach((node, i) => {
    const was = base.nodes[i], moved = MATTE.includes(node.name);
    assert.equal(node.name, was.name);
    const strip = (n) => JSON.stringify({ ...n, geometry: { ...n.geometry, groups: n.geometry?.groups?.map((g) => ({ ...g, materialIndex: 0 })) }, materialIndices: undefined });
    assert.equal(strip(node), strip(was), `${node.name}: only the material index may change`);
    const indices = JSON.stringify(node.materialIndices ?? node.geometry?.groups?.map((g) => g.materialIndex));
    if (moved) assert.ok(/\b3\b/.test(indices) && !/\b2\b/.test(indices), `${node.name} uses the matte slot`);
  });
  for (const [k, b] of Object.entries(next.buffers)) assert.equal(b.url, `../steering/${base.buffers[k].url}`.replace('../steering/../steering/', '../steering/'), k);
  assert.match(read('studio-photo-materials.js'), /'Matte machined steel': \{ surface: MATTE_METAL \}/);
});

test('Every importer of a changed module carries its release label, and the index fetch matches the head preload', () => {
  const inspector = read('studio-inspector.js');
  assert.match(inspector, /from '\.\/studio-photo-materials\.js\?v=steel-20261216'/);
  // 2026-12-23: the index names another steering package (steering-assembly-20261223), so it is asked for by a new label, and so
  // are the inspector that asks and the module that imports it. One specifier each: a second one would be a second download.
  // 2026-12-24: the index has one more project (jacket-20261224), so all of these moved on together once more.
  assert.match(inspector, /const RELEASE = 'real-20270118';/);
  const page = read('project-3d.html'), controller = read('project-case-3d.js');
  assert.match(page, /href="assets\/studio-motion\/index\.json\?v=real-20270118"/);
  assert.match(page, /<link rel="modulepreload" href="studio-inspector\.js\?v=real-20270118">/);
  assert.match(controller, /import\('\.\/studio-inspector\.js\?v=real-20270118'\)/);
  for (const file of ['project-case-3d.js', 'project-motion-story.js']) assert.match(read(file), /from '\.\/project-motion-labels\.js\?v=tours-20261224'/, file);
  assert.match(read('experience-exhibits.js'), /from '\.\/studio-photo-materials\.js\?v=steel-20261216'/);
  // 2026-12-23: the exhibit's catalogue changed (steering-assembly-20261223), so the chain that imports it has a newer label.
  assert.match(read('experience.js'), /from "\.\/experience-exhibits\.js\?v=guard-20270120"/);
  assert.match(read('experience-entry.js'), /import\('\.\/experience\.js\?v=guard-20270120'\)/);
  const studio = read('experience.html');
  for (const [ref, tag] of [['experience.js', 'guard-20270120'], ['experience-exhibits.js', 'guard-20270120'], ['studio-photo-materials.js', 'steel-20261216'], ['experience-entry.js', 'guard-20270120']]) {
    assert.ok(studio.includes(`${ref}?v=${tag}`), ref);
    assert.ok(!new RegExp(`${ref.replace('.', '\\.')}\\?v=(?!${tag})`).test(studio), `${ref}: one tag only`);
  }
});

// Triangles of each material, every vertex with all its attributes, in an order that does not depend on the file's.
function exhibit(url) {
  const glb = gunzipSync(bytes(url)), length = glb.readUInt32LE(12), doc = JSON.parse(glb.subarray(20, 20 + length).toString('utf8')), bin = glb.subarray(28 + length), sets = {};
  const view = (id) => { const a = doc.accessors[id], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], size = { 5126: 4, 5125: 4, 5123: 2 }[a.componentType], from = (doc.bufferViews[a.bufferView].byteOffset || 0) + (a.byteOffset || 0);
    return { stride: n * size, raw: bin.subarray(from, from + a.count * n * size), size }; };
  for (const { material, attributes, indices } of doc.meshes.flatMap((m) => m.primitives)) {
    const streams = Object.keys(attributes).sort().map((k) => view(attributes[k])), index = view(indices), set = sets[doc.materials[material].name] ||= [];
    const corner = (at) => { const v = index.size === 2 ? index.raw.readUInt16LE(at * 2) : index.raw.readUInt32LE(at * 4); return streams.map((s) => s.raw.toString('hex', v * s.stride, (v + 1) * s.stride)).join('.'); };
    for (let i = 0; i < index.raw.length / index.size; i += 3) set.push([corner(i), corner(i + 1), corner(i + 2)].join('|'));
  }
  for (const k of Object.keys(sets)) sets[k].sort();
  return { doc, sets, glb };
}

test('The room exhibit keeps every triangle of the matte export and has the bearings, cross screws and lock nuts added', () => {
  // (realism-20270118: this exhibit and its package by name; what the room shows since is held together by home-models.test.mjs)
  const live = json('models/room-current/index.json').projects.steering, source = { manifest: 'steering-assembly-20261223/manifest.c362f11984811a5b.json', sha256: 'c362f11984811a5b7d19aa815d2183df68d1989758658ccf95e7b76efa02123d' };
  const index = { url: 'models/room-current/steering.f96a09aaf3c75d73.glb.gz', sha256: 'f96a09aaf3c75d7396906d5f35278eff597e9da94fe50d1df84074b28242db56', bytes: 444600, glbBytes: 827480, triangles: 25552, frontYaw: -0.5667292443623301,
    bounds: { min: [-1.3999998569488525, 0, -1.387578010559082], max: [1.3999998569488525, 2.6226468086242676, 1.387578010559082] }, source: { manifest: `assets/studio-motion/${source.manifest}`, manifestSha256: source.sha256 } };
  const gz = bytes(index.url), { doc, sets, glb } = exhibit(index.url), before = exhibit('models/room-current/steering.b065bc84d245ad8a.glb.gz');
  assert.equal(sha(gz), index.sha256); assert.equal(gz.length, index.bytes); assert.equal(glb.length, index.glbBytes);
  assert.equal(index.source.manifest, `assets/studio-motion/${source.manifest}`); assert.equal(index.source.manifestSha256, source.sha256);
  const added = ['Ground bearing steel', 'Bearing shield steel', 'Black oxide steel', 'White nylon'];
  assert.deepEqual(before.doc.materials.map((m) => m.name), ['Graphite nonmetal structural parts', 'Dark carbon steering wheel - supported by original CAD cover',
    'Satin machined steel', 'Matte machined steel']);
  assert.deepEqual(doc.materials.slice(0, 4), before.doc.materials); assert.deepEqual(doc.materials.slice(4).map((m) => m.name), added);
  for (const name of Object.keys(before.sets)) assert.ok(sets[name].length === before.sets[name].length && sets[name].every((t, i) => t === before.sets[name][i]), `${name}: the same triangles`);
  const parts = doc.nodes.filter((n) => added.includes(n.name)).flatMap((n) => n.extras.sourceNodes).sort();
  assert.deepEqual(parts, [...[1, 2, 3].flatMap((k) => ['inner_ring', 'outer_ring', 'shields'].map((p) => `bearing_${k}_${p}`)), 'cross_screw_lower', 'cross_screw_upper',
    'lock_nut_lower', 'lock_nut_lower_insert', 'lock_nut_upper', 'lock_nut_upper_insert']);
  const matte = doc.materials[3].pbrMetallicRoughness, slot = json(`assets/studio-motion/${source.manifest}`).materials[3];
  matte.baseColorFactor.slice(0, 3).forEach((c, i) => assert.ok(Math.abs(c - slot.baseColor[i]) < 1e-12));
  assert.equal(matte.metallicFactor, 0.85); assert.equal(matte.roughnessFactor, 0.55);
  assert.equal(Object.values(before.sets).flat().length, 19144); assert.equal(Object.values(sets).flat().length, 25552); assert.equal(index.triangles, 25552);
  // The room sizes and places an exhibit by the union of its meshes' boxes: no added part may reach outside the published one.
  const box = (d) => { const p = d.meshes.flatMap((m) => m.primitives).map((q) => d.accessors[q.attributes.POSITION]); return [0, 1, 2].map((k) => [Math.min(...p.map((a) => a.min[k])), Math.max(...p.map((a) => a.max[k]))]); };
  assert.deepEqual(box(doc), box(before.doc));
  assert.deepEqual(index.bounds, { min: box(doc).map((b) => b[0]), max: box(doc).map((b) => b[1]) }); assert.equal(index.frontYaw, -0.5667292443623301);
  const catalog = read('experience-exhibits.js');
  assert.ok(catalog.includes(`"url": "${live.url}",\n    "bytes": ${live.bytes},\n    "triangles": ${live.triangles},`));
  assert.equal(catalog.match(/room-current\/steering\./g).length, 1);
  const rule = json('vercel.json').headers.find((r) => r.source === `/${index.url}`);
  assert.ok(rule && rule.headers.some((h) => h.value === 'public, max-age=31536000, immutable'), 'vercel.json: immutable rule for the exhibit');
});

// (steering-assembly-20261223: the pages read the covers with the bearings and cross screws; the matte-steel set stays as published)
for (const [set, before] of [['steering-steel-20261216', 'scanner-color-20261024'], ['steering-assembly-20261223', 'steering-steel-20261216']]) test(`Steering covers, ${set}: one dated set of four widths, the catalog copy changes only steering`, () => {
  const next = json(`assets/editorial/${set}/animation-covers.json`), base = json(`assets/editorial/${before}/animation-covers.json`);
  for (const key of Object.keys(base.projects)) if (key !== 'steering') assert.deepEqual(next.projects[key], base.projects[key], key);
  const entry = next.projects.steering;
  assert.deepEqual(entry.variants.map((v) => v.width), [480, 960, 1200, 1800]);
  for (const v of entry.variants) {
    assert.equal(v.src, `assets/editorial/${set}/steering-wide-${v.width}.webp`);
    const b = bytes(v.src); assert.equal(sha(b), v.sha256); assert.equal(b.length, v.bytes);
    assert.ok(entry.srcset.includes(`${v.src}?v=${v.sha256.slice(0, 12)} ${v.width}w`));
  }
  assert.equal(entry.coverProgress, 0); assert.equal(entry.alt, base.projects.steering.alt);
  // the cover is the sequence's frame 0
  assert.match(entry.sourceFrame, new RegExp(`^assets/exploded/${set}/sd/steering/00\\.webp\\?v=`));
  assert.equal(sha(bytes(entry.sourceFrame.split('?')[0])), entry.sourceFrameSha256);
  if (set !== 'steering-assembly-20261223') return;
  // 2026-12-24: the page reads a copy of this list with one project more (jacket-20261224); every other entry is this one's.
  const list = /fetch\('(assets\/editorial\/[^']+\/animation-covers\.json)'/.exec(read('case-study.js'))[1]; assert.equal(list, 'assets/editorial/jacket-20261224/animation-covers.json');
  const { jacket, ...others } = json(list).projects; assert.ok(jacket); assert.deepEqual(others, next.projects);
  for (const page of ['case-study.html', 'project-3d.html']) assert.ok(read(page).includes(`k==="steering"?"${set}/"`), `${page}: cover preload`);
  const home = read('index.html');
  // 2027-01-18: the homepage card shows the wheel with its grips (home-models-20270118); this set stays under the pinned story's page.
  for (const v of json('tools/home-models-20261224/sets/steering.json').cover.srcset) assert.ok(v.url.startsWith('assets/editorial/home-models-20270118/steering-wide-') && home.includes(`${v.url} ${v.width}w`), `homepage card ${v.width}w`);
  assert.ok(!/editorial\/white-20261011\/steering-wide|(?:white-20261022|steering-steel-20261216)\/steering-wide/.test(home));
});
