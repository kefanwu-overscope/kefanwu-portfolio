// home-traced-20270206: the steering, brake and scanner cards show ray-traced pictures (tools/ray-traced-20270206/README.md);
// home-traced-20270207: five more, jacket, lineFollower, pool, education and ftc (tools/ray-traced-20270207/README.md).
// (cage-20270207: steering's too in home-traced-20270207, with the printed lower bearing cage; tools/steering-cage-20270207/README.md)
// Only the homepage's cards: the project pages keep their covers, so the flight between the two meets two pictures of one pose.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url), LABEL = 'home-traced-20270206', CAGE = 'home-traced-20270207', MORE = ['jacket', 'lineFollower', 'pool', 'education', 'ftc'], KEYS = ['steering', 'brakeSim', 'scanner', ...MORE];
const bytes = (name) => readFileSync(new URL(name, root)), read = (name) => bytes(name).toString('utf8').replaceAll('\r\n', '\n'), json = (name) => JSON.parse(read(name));
const same = (url) => { const [name, v] = url.split('?v='), data = bytes(name); assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 12), v, name); return data; };
const size = (webp) => { // as Chrome writes them: a VP8X header, no alpha and no animation
  assert.equal(webp.toString('latin1', 12, 16), 'VP8X'); assert.equal(webp[20] & 0x12, 0); return [webp.readUIntLE(24, 3) + 1, webp.readUIntLE(27, 3) + 1];
};
const label = (key) => (key === 'steering' || MORE.includes(key) ? CAGE : LABEL);
const index = read('index.html'), next = json('assets/exploded/manifest-white-20270207.json'), before = json('assets/exploded/manifest-white-20270120.json');
const STAGE = { steering: 'home-models-20270207', brakeSim: 'home-models-20270118', scanner: 'scanner-20261223', ...Object.fromEntries(MORE.map((key) => [key, 'home-models-20270118'])) };

test('Eight cards have ray-traced covers in four widths, at most 1.3 times the bytes of the stage\'s, the five newest 1.05', () => {
  for (const key of KEYS) {
    const start = index.indexOf('<img ', index.indexOf(`id="project-${key}"`)), img = index.slice(start, index.indexOf('>', start));
    const steps = / srcset="([^"]+)"/.exec(img)[1].split(', ').map((s) => s.split(' '));
    assert.deepEqual(steps.map(([, w]) => w), ['480w', '960w', '1200w', '1800w'], key); assert.ok(img.includes(` src="${steps[1][0]}"`), key);
    for (const [url, w] of steps) {
      const width = parseInt(w, 10), data = same(url); assert.ok(url.startsWith(`assets/editorial/${label(key)}/${key}-wide-${width}.webp?v=`), url);
      assert.deepEqual(size(data), [width, width / 3 * 2], url);
      assert.ok(data.length <= (MORE.includes(key) ? 1.05 : 1.3) * bytes(`assets/editorial/${STAGE[key]}/${key}-wide-${width}.webp`).length, `${url}: ${data.length} bytes`);
    }
  }
  assert.equal(index.split(`assets/editorial/${LABEL}/`).length - 1, 2 * 5, 'brake and scanner'); assert.equal(index.split(`assets/editorial/${CAGE}/`).length - 1, 6 * 5, 'steering and the five newest, and no other card');
});

test('The manifest changes those eight cards only: the same poses, pace and size, other pictures', () => {
  assert.equal(next.revision, CAGE); assert.deepEqual(Object.keys(next.projects), Object.keys(before.projects));
  for (const [key, entry] of Object.entries(next.projects)) {
    const old = before.projects[key]; if (!KEYS.includes(key)) { assert.deepEqual(entry, old, key); continue; }
    for (const name of ['mode', 'label', 'width', 'height', 'fps', 'chunkVersion']) assert.equal(entry[name], old[name], `${key}: ${name}`);
    assert.equal(entry.frames.length, old.frames.length, key); assert.equal(entry.poster, entry.frames[0]);
    const files = entry.frames.map((url, i) => { assert.ok(url.startsWith(`assets/exploded/${label(key)}/sd/${key}/${String(i).padStart(3, '0')}.webp?v=`), url); const data = same(url); assert.deepEqual(size(data), [640, 427], url); return data; });
    const total = files.reduce((a, f) => a + f.length, 0); assert.deepEqual([entry.bytes, entry.chunkBytes], [total, total]); assert.ok(total <= 1.3 * old.bytes, `${key}: ${total} bytes`);
    const seen = [];
    for (const chunk of entry.chunks) {
      const data = same(chunk.url); assert.equal(data.length, chunk.bytes); assert.ok(chunk.frames.length <= (seen.length ? 16 : 4) && chunk.bytes <= 256 * 1024, chunk.url);
      for (const { index: at, offset, length } of chunk.frames) { assert.ok(data.subarray(offset, offset + length).equals(files[at]), `${key}: chunk frame ${at}`); seen.push(at); }
    }
    assert.deepEqual(seen, files.map((_, i) => i), key);
    if (MORE.includes(key)) assert.ok(total <= 1.05 * old.bytes, `${key}: ${total} bytes`);
    const note = json(entry.provenance), was = json(old.provenance); assert.equal(note.revision, label(key)); assert.equal(note.bytes, total);
    if (key === 'steering') { const live = json('assets/studio-motion/index.json').projects.steering; assert.deepEqual([note.sourceManifest, note.sourceManifestSha256], [`assets/studio-motion/${live.manifest}`, live.sha256], 'the model with the printed cage'); }
    for (const name of ['motion', 'motionSha256', ...(key === 'steering' ? [] : ['sourceManifest', 'sourceManifestSha256']), 'camera']) assert.deepEqual(note[name], was[name], `${key}: the same model, movement and camera (${name})`);
    same(note.cover);
  }
  const all = Object.values(next.projects), { chunkTransport: sum } = next;
  assert.deepEqual([sum.frameCount, sum.chunkCount, sum.bytes], [all.reduce((a, p) => a + p.frames.length, 0), all.reduce((a, p) => a + p.chunks.length, 0), all.reduce((a, p) => a + p.chunkBytes, 0)]);
});

test('The project pages keep their own covers, and the new folders are immutable', () => {
  for (const name of ['case-study.html', 'project-3d.html', 'case-study.js', 'experience.html', 'project-data.js', 'case-study-data.js']) assert.ok(!/home-traced-202702/.test(read(name)), name);
  const page = read('case-study.js');
  for (const key of KEYS) {
    assert.ok(page.includes(`${key}: 'assets/editorial/${STAGE[key]}/'`), `${key}: the stage's cover`);
    for (const html of ['case-study.html', 'project-3d.html']) assert.ok(read(html).includes(`${key}:"${STAGE[key]}/"`), `${html}: ${key}, the preloaded cover is the stage's`);
  }
  const rules = json('vercel.json').headers;
  for (const name of [LABEL, CAGE]) for (const dir of ['editorial', 'exploded']) assert.equal(rules.find((r) => r.source === `/assets/${dir}/${name}/:path*`)?.headers[0].value, 'public, max-age=31536000, immutable', dir);
});
