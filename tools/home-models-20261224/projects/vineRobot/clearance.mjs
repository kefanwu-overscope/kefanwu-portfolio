// Does anything run into anything while the homepage card plays?
//
//   node tools/home-models-20261224/projects/vineRobot/clearance.mjs [--steps 148]     exit code 1 when a part runs into another, or when a control finds nothing
//
// The package as the page plays it: the body's stored growth at the card's progress, the spool at the card's angle (card.mjs). The body and the spool are tried
// against every other part, triangle against triangle. Parts that touch in the cover (the body in its outlet, the spool's core on its bearings) are the
// robot's own joints; any other pair that crosses is a fault. The controls play the card with one thing wrong and must be caught.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { readBufferView, sampleLinear, sampleSpan } from '../../../../studio-motion-runtime.js';
import { VINE } from '../../../../project-model-tour-vineRobot-spool-20261223.js';
import { SPOOL, SPOOL_PARTS, grown, turned } from './card.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), file = path.resolve(here, '../../../..', JSON.parse(fs.readFileSync(path.join(here, 'project.json'), 'utf8')).package.manifest);
const manifest = JSON.parse(fs.readFileSync(file, 'utf8')), load = (one) => { const raw = zlib.gunzipSync(fs.readFileSync(path.join(path.dirname(file), one.url))); return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength); };
const still = load(manifest.buffers.geometry), motion = load(manifest.buffers.motion), steps = Number(process.argv[process.argv.indexOf('--steps') + 1]) || 148;

// A part: its points, its triangles, and a tree of boxes over them (at most 4 triangles in a leaf).
function tree(p, tri) {
  const n = tri.length / 3, order = Uint32Array.from({ length: n }, (_, i) => i), mid = new Float32Array(3 * n), nodes = [];
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) mid[3 * t + k] = (p[3 * tri[3 * t] + k] + p[3 * tri[3 * t + 1] + k] + p[3 * tri[3 * t + 2] + k]) / 3;
  const build = (from, to) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], at = nodes.push(null) - 1;
    for (let i = from; i < to; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const v = p[3 * tri[3 * order[i] + j] + k]; b[k] = Math.min(b[k], v); b[k + 3] = Math.max(b[k + 3], v); }
    nodes[at] = { b, from, to, left: -1, right: -1 }; if (to - from <= 4) return at;
    const axis = [0, 1, 2].reduce((a, k) => (b[k + 3] - b[k] > b[a + 3] - b[a] ? k : a), 0), half = (from + to) >> 1;
    order.set(order.slice(from, to).sort((x, y) => mid[3 * x + axis] - mid[3 * y + axis]), from);
    nodes[at].left = build(from, half); nodes[at].right = build(half, to); return at;
  };
  build(0, n); return { p, tri, order, nodes };
}
const point = (s, t, j) => { const i = 3 * s.tri[3 * t + j]; return [s.p[i], s.p[i + 1], s.p[i + 2]]; };
function cuts(p, q, [a, b, c]) {   // does the segment p-q go through the triangle?
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], g = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(g) < 1e-14) return false;
  const s = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / g; if (u < 0 || u > 1) return false;
  const k = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * k[0] + d[1] * k[1] + d[2] * k[2]) / g; if (v < 0 || u + v > 1) return false;
  const t = (f[0] * k[0] + f[1] * k[1] + f[2] * k[2]) / g; return t >= 0 && t <= 1;
}
function crossing(A, B) {
  const stack = [[0, 0]];
  while (stack.length) {
    const [i, j] = stack.pop(), a = A.nodes[i], b = B.nodes[j]; if ([0, 1, 2].some((k) => a.b[k] > b.b[k + 3] || b.b[k] > a.b[k + 3])) continue;
    if (a.left < 0 && b.left < 0) {
      for (let x = a.from; x < a.to; x++) for (let y = b.from; y < b.to; y++) { const p = [0, 1, 2].map((k) => point(A, A.order[x], k)), q = [0, 1, 2].map((k) => point(B, B.order[y], k));
        for (let k = 0; k < 3; k++) { if (cuts(p[k], p[(k + 1) % 3], q)) return p[k]; if (cuts(q[k], q[(k + 1) % 3], p)) return q[k]; } }
    } else if (b.left < 0 || (a.left >= 0 && a.to - a.from > b.to - b.from)) stack.push([a.left, j], [a.right, j]); else stack.push([i, b.left], [i, b.right]);
  }
  return null;
}

const meshes = manifest.nodes.map((node) => { const p = readBufferView(still, node.geometry.position), at = node.geometry.index ? Uint32Array.from(readBufferView(still, node.geometry.index)) : Uint32Array.from({ length: p.length / 3 }, (_, i) => i); return { name: node.name, node, p, tri: at }; });
const body = meshes.find((one) => one.name === VINE), track = body.node.tracks.deformationPosition, spool = new Set(SPOOL_PARTS);
const fixed = meshes.filter((one) => one !== body && !spool.has(one.name)).map((one) => ({ name: one.name, solid: tree(one.p, one.tri) }));
const bodyAt = (progress, by = [0, 0, 0]) => { const out = new Float32Array(body.p.length); sampleLinear(TRACK, out.length, sampleSpan(progress, manifest.sampleCount), out); for (let i = 0; i < out.length; i++) out[i] += by[i % 3]; return tree(out, body.tri); };
const TRACK = { ...track, array: readBufferView(motion, track), frameMap: track.frameMap ? readBufferView(motion, track.frameMap) : null, elementMap: track.elementMap ? readBufferView(motion, track.elementMap) : null };
const spoolAt = (angle, by = [0, 0, 0]) => { const c = Math.cos(angle), s = Math.sin(angle); return [...spool].map((name) => { const one = meshes.find((m) => m.name === name), p = new Float32Array(one.p.length);
  for (let i = 0; i < p.length; i += 3) { const x = one.p[i] - SPOOL[0], y = one.p[i + 1] - SPOOL[1]; p[i] = SPOOL[0] + c * x - s * y + by[0]; p[i + 1] = SPOOL[1] + s * x + c * y + by[1]; p[i + 2] = one.p[i + 2] + by[2]; } return { name, solid: tree(p, one.tri) }; }); };
function touching(t, wrong = {}) {
  const now = [{ name: VINE, solid: bodyAt(grown(t), wrong.body) }, ...spoolAt(turned(t), wrong.spool)], found = new Map();
  for (const a of now) for (const b of a.name === VINE ? [...fixed, ...now.slice(1)] : fixed) { const p = crossing(a.solid, b.solid); if (p) found.set(`${a.name.split(' — ')[0]} | ${b.name}`, p.map((v) => +v.toFixed(3))); }
  return found;
}
const home = touching(0), bad = new Map(), length = [];
for (let i = 0; i <= steps; i++) { const t = i / steps; for (const [pair, at] of touching(t)) if (!home.has(pair) && !bad.has(pair)) bad.set(pair, { t: +t.toFixed(3), at }); if (i % steps === 0) length.push(bodyAt(grown(t)).nodes[0].b[0]); }
console.log(`own joints in the cover: ${[...home.keys()].join('; ') || 'none'}`);
console.log(`card: ${steps + 1} poses, the tip goes from x ${length[0].toFixed(3)} to ${length[1].toFixed(3)}: ${bad.size ? 'runs into something' : 'clear'}`); for (const [pair, { t, at }] of bad) console.log(`   ${pair}   first at ${t}, ${at}`);
let missed = 0;
for (const [name, wrong] of [['the grown body 0.35 lower, through its converter', { body: [0, 0, -.35] }], ['the spool 0.35 to one side, through its frame', { spool: [0, .35, 0] }]]) {
  const caught = [...touching(1, wrong).keys()].filter((pair) => !home.has(pair) && pair.startsWith(wrong.body ? 'Functional' : 'mat_')); if (!caught.length) missed++;
  console.log(`control, ${name}: ${caught.length ? `caught (${caught.slice(0, 3).join('; ')})` : 'NOT caught'}`);
}
process.exitCode = bad.size || missed ? 1 : 0;
