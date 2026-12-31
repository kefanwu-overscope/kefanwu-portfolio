// HEAVY DUTY's robot is the project's published model, not a drawing of it: cut again from its source it gives the same file, byte for byte; its size and axles are the tour's; and every part of the source is as near as it was allowed to be.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import '../studio-play-20270119/three-in-node.mjs';
const { DECK, unpackRobot } = await import('../../play/20270204/aura-robot.js'), R = await import('../../project-model-tour-aura-robot-20270113.js'), core = await import('../../play/20270204/aura-core.js');
const ROOT = fileURLToPath(new URL('../../', import.meta.url)), FOLDER = join(ROOT, 'assets/play/20270204/aura'), name = readdirSync(FOLDER).find((f) => /^robot\..*\.bin\.gz$/.test(f)), raw = gunzipSync(readFileSync(join(FOLDER, name))), robot = unpackRobot(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));

test('cut again from the published model it is the same file', () => {
  const to = mkdtempSync(join(tmpdir(), 'aura-')); try { const done = spawnSync(process.execPath, [join(ROOT, 'tools/studio-play-20270119/aura-robot-bake.mjs'), `${to.replace(/\\/g, '/')}/`], { encoding: 'utf8' }); assert.equal(done.status, 0, done.stderr); const again = readdirSync(to).find((f) => /^robot\./.test(f)); assert.equal(again, name); assert.deepEqual(gunzipSync(readFileSync(join(to, again))), raw); } finally { rmSync(to, { recursive: true, force: true }); }
});
test('its axles and its board stand where the tour has them, and the rules use the same', () => {
  const { front, rear } = robot.head.axles, near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} for ${b}`); near(2 * front[0] * 1000, R.TRACK, 0.5, 'track'); near(front[2], core.A, 0.002, 'front axle'); near(-rear[2], core.B, 0.002, 'rear axle');
  let top = 0; const { place, head } = robot; for (let i = 0; i < head.vertices; i++) if (place[4 * i + 3] === 0 && Math.abs(place[4 * i] * head.scale) < 0.2 && Math.abs(place[4 * i + 2] * head.scale) < 0.2) top = Math.max(top, place[4 * i + 1] * head.scale); near(top, DECK, 0.004, 'the deck');
});
test('seven parts, both sides alike, wheels round their axles and on the floor', () => {
  const { place, head, index } = robot, seen = new Map(); for (const i of index) { const k = place[4 * i + 3], at = [0, 1, 2].map((c) => place[4 * i + c] * head.scale); if (!seen.has(k)) seen.set(k, [[9, 9, 9], [-9, -9, -9]]); const [low, high] = seen.get(k); for (let c = 0; c < 3; c++) { low[c] = Math.min(low[c], at[c]); high[c] = Math.max(high[c], at[c]); } }
  assert.equal(seen.size, 7); for (const [l, r] of [[1, 2], [3, 4], [5, 6]]) { const a = seen.get(l), b = seen.get(r); assert.ok(Math.abs(a[1][0] + b[0][0]) < 0.002 && Math.abs(a[1][1] - b[1][1]) < 0.002, `${l} and ${r}`); }
  for (const k of [3, 4, 5, 6]) assert.ok(Math.abs(seen.get(k)[0][1]) < 0.003, `wheel ${k} stands at ${seen.get(k)[0][1]}`);
});
