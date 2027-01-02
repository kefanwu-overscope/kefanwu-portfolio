// home-models-20261224: the homepage's card, the arrival's drawing and the studio's exhibit of a project all come from one model package.
// tools/home-models-20261224/sets/<key>.json records what was made from which package; this checks the files against it, and, once
// join.cjs has put them on the pages, the pages against the files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const root = new URL('../../', import.meta.url), home = 'tools/home-models-20261224/';
const bytes = (name) => readFileSync(new URL(name, root)), read = (name) => bytes(name).toString('utf8').replaceAll('\r\n', '\n'), json = (name) => JSON.parse(read(name));
const sha = (data) => createHash('sha256').update(data).digest('hex');
const sets = existsSync(new URL(`${home}sets/`, root)) ? readdirSync(new URL(`${home}sets/`, root)).filter((name) => name.endsWith('.json')).map((name) => json(`${home}sets/${name}`)) : [];
const index = read('index.html'), manifest = json(/data-manifest="([^"]+)"/.exec(index)[1]), joined = /^home-(models|traced)-/.test(manifest.revision);
// On the pages: the homepage's manifest names this set's own frames. Another person's project may be half made, or wait for its tour, beside a joined one.
const own = ({ key, frames }) => Boolean(frames) && manifest.projects[key]?.poster === frames.entry.poster;
// 2027-01-02: three cards show ray-traced pictures of the same models (home-traced.test.mjs); their line drawing, arrival and exhibit are still the set's.
const traced = ({ key }) => Boolean(manifest.projects[key]?.poster.match(/^assets\/exploded\/home-traced-2027020[67]\//)), shown = (set) => own(set) || traced(set);
const same = (url, what) => { const [name, v] = url.split('?v='); const data = bytes(name); assert.equal(sha(data).slice(0, 12), v, `${what}: ${name}`); return data; };

test('Every set comes from one package, and every file has the bytes its record names', () => {
  for (const set of sets) {
    const { key, package: source, cover, frames, lines, arrival, exhibit } = set;
    for (const [name, step] of Object.entries({ cover, frames, lines, arrival, exhibit })) if (step) assert.equal(step.manifestSha256, source.sha256, `${key}: ${name}`);
    if (existsSync(new URL(source.manifest, root))) assert.equal(sha(bytes(source.manifest)), source.sha256, `${key}: package`);
    if (cover?.placed.length || shown(set)) for (const { url } of cover?.srcset || []) same(url, key);
    if (frames) {
      const { entry } = frames;
      let total = 0;
      const files = entry.frames.map((url) => { const data = same(url, key); total += data.length; return data; });
      assert.equal(entry.bytes, total); assert.equal(entry.chunkBytes, total); assert.equal(entry.poster, entry.frames[0]);
      // (steering, 2026-12-28: its published movement as it was, 121 steps at 40 a second, of the new model)
      const [count, fps] = key === 'steering' ? [121, 40] : [150, 60]; assert.equal(entry.frames.length, count, `${key}: frames`); assert.equal(entry.fps, fps);
      const seen = [];
      for (const chunk of entry.chunks) {
        const data = same(chunk.url, key); assert.equal(data.length, chunk.bytes); assert.ok(chunk.frames.length <= (seen.length ? 16 : 4) && chunk.bytes <= 256 * 1024);
        for (const { index: at, offset, length } of chunk.frames) { assert.ok(data.subarray(offset, offset + length).equals(files[at]), `${key}: chunk frame ${at}`); seen.push(at); }
      }
      assert.deepEqual(seen, files.map((_, i) => i));
      assert.ok(frames.union.every((v) => v > .004 && v < .996), `${key}: nothing is cut off at the plate's edge`);
      for (const [name, row] of Object.entries(frames.windows)) assert.ok(row.gap >= .012, `${key}: nothing is cut off in the ${name} window`);
      assert.equal(sha(bytes(`${home}projects/${key}/card.mjs`)), frames.motionSha256, `${key}: the frames are of the motion in card.mjs`);
    }
    if (exhibit) {
      const { entry } = exhibit, data = bytes(entry.url), glb = gunzipSync(data);
      assert.equal(sha(data), entry.sha256); assert.equal(data.length, entry.bytes); assert.equal(glb.length, entry.glbBytes); assert.ok(entry.url.includes(entry.sha256.slice(0, 16)));
      const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
      assert.equal(doc.extras.source.manifestSha256, source.sha256, `${key}: the exhibit's own note of its package`);
      assert.doesNotMatch(JSON.stringify(doc.materials), /"finish"/, `${key}: no finish the room cannot draw`);
    }
  }
});

test('The pages show the new sets', { skip: joined ? false : 'join.cjs has not been applied yet' }, () => {
  const rules = json('vercel.json').headers.map((rule) => rule.source), covered = (name) => assert.ok(rules.some((rule) => rule === `/${name}` || rule.endsWith(':path*') && `/${name}`.startsWith(rule.slice(0, -6))), `vercel.json: ${name}`);
  const room = json('models/room-current/index.json').projects, catalog = read('experience-exhibits.js');
  assert.ok(sets.some(shown), 'the manifest of this round shows none of its sets');
  for (const { key, cover, frames, lines, arrival, exhibit } of sets.filter(shown)) {
    const from = index.indexOf(`id="project-${key}"`), start = index.indexOf('<img ', from), img = index.slice(start, index.indexOf('>', start));
    if (traced({ key })) assert.match(img, new RegExp(`assets/editorial/home-traced-2027020[67]/${key}-wide-`), `${key}: cover`);
    else assert.ok(img.includes(`srcset="${cover.srcset.map(({ url, width }) => `${url} ${width}w`).join(', ')}"`), `${key}: cover`);
    if (!traced({ key })) for (const [name, value] of Object.entries(frames.entry)) assert.deepEqual(manifest.projects[key][name], value, `${key}: ${name}`);
    const [small, big, , , , , folder] = lines.row;
    assert.ok(read('card-drawing-20261027.js').includes(`    ${key}: ["${small}", "${big}", ${lines.row.slice(2, 6).join(', ')}, "${folder}"],`), `${key}: line drawing`);
    same(`${folder}${key}-600.webp?v=${small}`, key); same(`${folder}${key}.webp?v=${big}`, key);
    const [tag, steps, date] = arrival.row;
    assert.ok(read('project-motion-arrival.js').includes(`${key}: ['${tag}', ${steps}, '${date}']`), `${key}: arrival`);
    for (let i = 0; i < steps; i++) for (const width of [900, 1800]) assert.ok(existsSync(new URL(`assets/detail-drawing-${date}/${key}.${tag}/${i}-${width}.webp`, root)));
    // (a project the room stays as it is for says why; steering since its printed lower cage, steering-cage-20270207, which has no frames of its own here either: the card's are ray traced)
    if (!exhibit) assert.ok(json(`${home}projects/${key}/project.json`).exhibit.keep, `${key}: no exhibit, and no reason`);
    else { assert.deepEqual(room[key], exhibit.entry); assert.ok(catalog.includes(`"url": "${exhibit.entry.url}",\n    "bytes": ${exhibit.entry.bytes},`), `${key}: exhibit`); }
    for (const name of [cover.srcset[0].url, ...(frames ? [frames.entry.poster, frames.entry.chunks[0].url] : []), `${folder}${key}.webp`, `assets/detail-drawing-${date}/${key}.${tag}/0-900.webp`, ...(exhibit ? [exhibit.entry.url] : [])]) covered(name.split('?')[0]);
  }
  const totals = Object.values(manifest.projects), { chunkTransport: sum } = manifest;
  assert.deepEqual([sum.frameCount, sum.chunkCount, sum.bytes], [totals.reduce((a, p) => a + p.frames.length, 0), totals.reduce((a, p) => a + p.chunks.length, 0), totals.reduce((a, p) => a + p.chunkBytes, 0)]);
});
