// home-traced-20270206: the steering, brake and scanner cards show ray-traced pictures (tools/ray-traced-20270206/README.md).
// Only the homepage's cards: the project pages keep their covers, so the flight between the two meets two pictures of one pose.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url), LABEL = 'home-traced-20270206', KEYS = ['steering', 'brakeSim', 'scanner'];
const bytes = (name) => readFileSync(new URL(name, root)), read = (name) => bytes(name).toString('utf8').replaceAll('\r\n', '\n'), json = (name) => JSON.parse(read(name));
const same = (url) => { const [name, v] = url.split('?v='), data = bytes(name); assert.equal(createHash('sha256').update(data).digest('hex').slice(0, 12), v, name); return data; };
const size = (webp) => { // as Chrome writes them: a VP8X header, no alpha and no animation
  assert.equal(webp.toString('latin1', 12, 16), 'VP8X'); assert.equal(webp[20] & 0x12, 0); return [webp.readUIntLE(24, 3) + 1, webp.readUIntLE(27, 3) + 1];
};
const index = read('index.html'), next = json('assets/exploded/manifest-white-20270206.json'), before = json('assets/exploded/manifest-white-20270120.json');
const STAGE = { steering: 'home-models-20270118', brakeSim: 'home-models-20270118', scanner: 'scanner-20261223' };

test('Three cards have ray-traced covers in four widths, at most 1.3 times the bytes of the stage\'s', () => {
  for (const key of KEYS) {
    const start = index.indexOf('<img ', index.indexOf(`id="project-${key}"`)), img = index.slice(start, index.indexOf('>', start));
    const steps = / srcset="([^"]+)"/.exec(img)[1].split(', ').map((s) => s.split(' '));
    assert.deepEqual(steps.map(([, w]) => w), ['480w', '960w', '1200w', '1800w'], key); assert.ok(img.includes(` src="${steps[1][0]}"`), key);
    for (const [url, w] of steps) {
      const width = parseInt(w, 10), data = same(url); assert.ok(url.startsWith(`assets/editorial/${LABEL}/${key}-wide-${width}.webp?v=`), url);
      assert.deepEqual(size(data), [width, width / 3 * 2], url);
      assert.ok(data.length <= 1.3 * bytes(`assets/editorial/${STAGE[key]}/${key}-wide-${width}.webp`).length, `${url}: ${data.length} bytes`);
    }
  }
  assert.equal(index.split(`assets/editorial/${LABEL}/`).length - 1, 3 * 5, 'and no other card');
});

test('The manifest changes those three cards only: the same poses, pace and size, other pictures', () => {
  assert.equal(next.revision, LABEL); assert.deepEqual(Object.keys(next.projects), Object.keys(before.projects));
  for (const [key, entry] of Object.entries(next.projects)) {
    const old = before.projects[key]; if (!KEYS.includes(key)) { assert.deepEqual(entry, old, key); continue; }
    for (const name of ['mode', 'label', 'width', 'height', 'fps', 'chunkVersion']) assert.equal(entry[name], old[name], `${key}: ${name}`);
    assert.equal(entry.frames.length, old.frames.length, key); assert.equal(entry.poster, entry.frames[0]);
    const files = entry.frames.map((url, i) => { assert.ok(url.startsWith(`assets/exploded/${LABEL}/sd/${key}/${String(i).padStart(3, '0')}.webp?v=`), url); const data = same(url); assert.deepEqual(size(data), [640, 427], url); return data; });
    const total = files.reduce((a, f) => a + f.length, 0); assert.deepEqual([entry.bytes, entry.chunkBytes], [total, total]); assert.ok(total <= 1.3 * old.bytes, `${key}: ${total} bytes`);
    const seen = [];
    for (const chunk of entry.chunks) {
      const data = same(chunk.url); assert.equal(data.length, chunk.bytes); assert.ok(chunk.frames.length <= (seen.length ? 16 : 4) && chunk.bytes <= 256 * 1024, chunk.url);
      for (const { index: at, offset, length } of chunk.frames) { assert.ok(data.subarray(offset, offset + length).equals(files[at]), `${key}: chunk frame ${at}`); seen.push(at); }
    }
    assert.deepEqual(seen, files.map((_, i) => i), key);
    const note = json(entry.provenance), was = json(old.provenance); assert.equal(note.revision, LABEL); assert.equal(note.bytes, total);
    for (const name of ['motion', 'motionSha256', 'sourceManifest', 'sourceManifestSha256', 'camera']) assert.deepEqual(note[name], was[name], `${key}: the same model, movement and camera (${name})`);
    same(note.cover);
  }
  const all = Object.values(next.projects), { chunkTransport: sum } = next;
  assert.deepEqual([sum.frameCount, sum.chunkCount, sum.bytes], [all.reduce((a, p) => a + p.frames.length, 0), all.reduce((a, p) => a + p.chunks.length, 0), all.reduce((a, p) => a + p.chunkBytes, 0)]);
});

test('The project pages keep their own covers, and the new folders are immutable', () => {
  for (const name of ['case-study.html', 'project-3d.html', 'case-study.js', 'experience.html', 'project-data.js', 'case-study-data.js']) assert.ok(!read(name).includes(LABEL), name);
  const page = read('case-study.js');
  for (const key of KEYS) {
    assert.ok(page.includes(`${key}: 'assets/editorial/${STAGE[key]}/'`), `${key}: the stage's cover`);
    for (const html of ['case-study.html', 'project-3d.html']) assert.ok(read(html).includes(`${key}:"${STAGE[key]}/"`), `${html}: ${key}, the preloaded cover is the stage's`);
  }
  const rules = json('vercel.json').headers;
  for (const dir of ['editorial', 'exploded']) assert.equal(rules.find((r) => r.source === `/assets/${dir}/${LABEL}/:path*`)?.headers[0].value, 'public, max-age=31536000, immutable', dir);
});
