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

test('The studio index points steering at the matte-steel source; only the material slots differ from the published one', () => {
  const entry = json('assets/studio-motion/index.json').projects.steering;
  assert.equal(entry.manifest, 'steering-steel-20261216/manifest.7c7af81339ed349c.json');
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

test('Every importer of a changed module carries steel-20261216, and the index fetch matches the head preload', () => {
  const inspector = read('studio-inspector.js');
  assert.match(inspector, /from '\.\/studio-photo-materials\.js\?v=steel-20261216'/);
  assert.match(inspector, /const RELEASE = 'steel-20261216';/);
  assert.match(read('project-3d.html'), /href="assets\/studio-motion\/index\.json\?v=steel-20261216"/);
  assert.match(read('experience-exhibits.js'), /from '\.\/studio-photo-materials\.js\?v=steel-20261216'/);
  assert.match(read('experience.js'), /from "\.\/experience-exhibits\.js\?v=steel-20261216"/);
  assert.match(read('experience-entry.js'), /import\('\.\/experience\.js\?v=steel-20261216'\)/);
  const studio = read('experience.html');
  for (const ref of ['experience.js', 'experience-exhibits.js', 'studio-photo-materials.js', 'experience-entry.js']) {
    assert.ok(studio.includes(`${ref}?v=steel-20261216`), ref);
    assert.ok(!new RegExp(`${ref.replace('.', '\\.')}\\?v=(?!steel-20261216)`).test(studio), `${ref}: one tag only`);
  }
});

test('The room exhibit is the matte re-export: same triangle count, one more material', () => {
  const index = json('models/room-current/index.json').projects.steering;
  assert.equal(index.url, 'models/room-current/steering.b065bc84d245ad8a.glb.gz');
  const gz = bytes(index.url);
  assert.equal(sha(gz), index.sha256); assert.equal(gz.length, index.bytes);
  const glb = gunzipSync(gz); assert.equal(glb.length, index.glbBytes);
  const length = glb.readUInt32LE(12), doc = JSON.parse(glb.subarray(20, 20 + length).toString('utf8'));
  assert.deepEqual(doc.materials.map((m) => m.name), ['Graphite nonmetal structural parts', 'Dark carbon steering wheel - supported by original CAD cover',
    'Satin machined steel', 'Matte machined steel']);
  const matte = doc.materials[3].pbrMetallicRoughness, source = json(`assets/studio-motion/${json('assets/studio-motion/index.json').projects.steering.manifest}`).materials[3];
  matte.baseColorFactor.slice(0, 3).forEach((c, i) => assert.ok(Math.abs(c - source.baseColor[i]) < 1e-12));
  assert.equal(matte.metallicFactor, 0.85); assert.equal(matte.roughnessFactor, 0.55);
  assert.equal(index.triangles, 19144);
  const catalog = read('experience-exhibits.js');
  assert.ok(catalog.includes(`"url": "${index.url}",\n    "bytes": ${index.bytes},`));
  assert.ok(!catalog.includes('steering.db681ab9882824eb') && !catalog.includes('steering.b964d11629260d4d'));
  const rule = json('vercel.json').headers.find((r) => r.source === `/${index.url}`);
  assert.ok(rule && rule.headers.some((h) => h.value === 'public, max-age=31536000, immutable'));
});

test('Steering covers: one dated set of four widths, the catalog copy changes only steering', () => {
  const renderer = read('case-study.js');
  assert.ok(renderer.includes("fetch('assets/editorial/steering-steel-20261216/animation-covers.json'"));
  const next = json('assets/editorial/steering-steel-20261216/animation-covers.json'), base = json('assets/editorial/scanner-color-20261024/animation-covers.json');
  for (const key of Object.keys(base.projects)) if (key !== 'steering') assert.deepEqual(next.projects[key], base.projects[key], key);
  const entry = next.projects.steering;
  assert.deepEqual(entry.variants.map((v) => v.width), [480, 960, 1200, 1800]);
  for (const v of entry.variants) {
    assert.equal(v.src, `assets/editorial/steering-steel-20261216/steering-wide-${v.width}.webp`);
    const b = bytes(v.src); assert.equal(sha(b), v.sha256); assert.equal(b.length, v.bytes);
    assert.ok(entry.srcset.includes(`${v.src}?v=${v.sha256.slice(0, 12)} ${v.width}w`));
  }
  assert.equal(entry.coverProgress, 0); assert.equal(entry.alt, base.projects.steering.alt);
  const home = read('index.html');
  for (const v of entry.variants) assert.ok(home.includes(`${v.src}?v=${v.sha256.slice(0, 12)} ${v.width}w`), `homepage card ${v.width}w`);
  assert.ok(!/editorial\/white-20261011\/steering-wide|white-20261022\/steering-wide/.test(home));
});
