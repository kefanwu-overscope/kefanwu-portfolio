'use strict';
// The studio room's copy of a model: tools/room-exhibits/export.mjs as it is, on this one package, in the project's scratch folder.
// The room draws ordinary finishes only and every triangle counts there, so a package that was made for a close look is prepared first:
//   leaveOut   selectors of parts the room does not need (what is hidden at rest is left out anyway)
//   ratio, parts: [[selectors, ratio], ...], maxError   how many triangles stay, in all and part by part (the first that fits counts)
//   together: [[selectors, ratio, error], ...]   parts that are the faces, edges and hole walls of one piece, thinned as that piece: the exporter
//                keeps every part's outline, so a plate full of holes, or a chain of loose links, stays heavy however low its ratio is; one part alone will do
//                [selectors, ratio, error, 'reshade']   its shading is taken from the triangles that stay, by their size: a flat plate whose holes have bent
//                rims would otherwise show the rims' shading in long streaks across the plate
//                [selectors, ratio, error, 'rod']   puts a plain round bar of the part's own length and width in place of one part: a thread or a toothed wheel, too fine to be thinned
//   materials: { '<name>': { baseColor, roughness, metalness, opacity, ... } }   how the room shows a finish it does not know
// A see-through `film` wall becomes a plain thin sheet of its own tint; every other finish keeps its slot's colour, metalness and roughness.
const crypto = require('crypto'), fs = require('fs'), path = require('path'), zlib = require('zlib'), { pathToFileURL } = require('url'), { spawnSync } = require('child_process');
const { ROOT } = require('./lib/paths.cjs');
const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));

// A round bar along the longest side of a part's box, as long and as wide as the part.
function rod(points, sides = 16) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], position = [], normal = [], index = [];
  points.forEach((value, i) => { low[i % 3] = Math.min(low[i % 3], value); high[i % 3] = Math.max(high[i % 3], value); });
  const size = high.map((value, i) => value - low[i]), w = size.indexOf(Math.max(...size)), u = (w + 1) % 3, v = (w + 2) % 3, radius = (size[u] + size[v]) / 4;
  const add = (angle, end, across, along) => {
    const at = [], way = [], c = Math.cos(angle), s = Math.sin(angle);
    at[u] = (low[u] + high[u]) / 2 + radius * c * (along && across === 0 ? 0 : 1); at[v] = (low[v] + high[v]) / 2 + radius * s * (along && across === 0 ? 0 : 1); at[w] = end ? high[w] : low[w];
    way[u] = along ? 0 : c; way[v] = along ? 0 : s; way[w] = along; position.push(...at); normal.push(...way); return position.length / 3 - 1;
  };
  for (let i = 0; i < sides; i++) {
    const a = 2 * Math.PI * i / sides, b = 2 * Math.PI * (i + 1) / sides, p = add(a, 0, 1, 0), q = add(b, 0, 1, 0), r = add(b, 1, 1, 0), t = add(a, 1, 1, 0);
    index.push(p, q, r, p, r, t);
    index.push(add(0, 0, 0, -1), add(b, 0, 1, -1), add(a, 0, 1, -1), add(0, 1, 0, 1), add(a, 1, 1, 1), add(b, 1, 1, 1));
  }
  return { position: Float32Array.from(position), normal: Float32Array.from(normal), index: Uint32Array.from(index) };
}

// Thins each set of parts as one mesh and gives every part its own triangles back. No vertex moves; the outermost ones stay, so the size stays too.
async function together(sets, manifest, part, matches, site, at) {
  const load = (file) => import(pathToFileURL(path.join(site, file)).href);
  const { MeshoptSimplifier: simplify } = await load('tools/lod/vendor/meshopt_simplifier.mjs'), { readBufferView } = await load('studio-motion-runtime.js');
  await simplify.ready;
  const file = path.join(site, at, manifest.buffers.geometry.url.split('?')[0]), raw = zlib.gunzipSync(fs.readFileSync(file)), done = new Map(), report = [];
  const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), added = []; let end = raw.length;
  const rest = zlib.gunzipSync(fs.readFileSync(path.join(site, at, manifest.buffers.initialMotion.url.split('?')[0]))), still = rest.buffer.slice(rest.byteOffset, rest.byteOffset + rest.byteLength);
  const first = (track) => { const from = (track.frameMap ? readBufferView(still, track.frameMap)[0] : 0) * track.valuesPerFrame; return Array.from(readBufferView(still, track).slice(from, from + track.valuesPerFrame)); };
  const place = (node) => JSON.stringify(['position', 'quaternion', 'scale'].map((track) => (node.initialTracks?.[track] ? first(node.initialTracks[track]) : node.transform?.[track] || null)?.map((value) => +value.toFixed(6))));
  for (const [selectors, ratio, error = .002, shape] of sets) {
    const shading = shape === 'reshade';
    if (shape !== undefined && !shading && shape !== 'rod') throw new Error(`exhibit.together ${JSON.stringify(selectors)}: "${shape}" is not known here`);
    const nodes = manifest.nodes.filter((node) => node.visible !== false && matches(selectors, part(node)));
    if (!nodes.length) throw new Error(`exhibit.together ${JSON.stringify(selectors)} finds no part`);
    const wrong = nodes.find((node) => done.has(node.name) || (node.geometry.groups || []).length > 1 || node.initialTracks?.deformationPosition || place(node) !== place(nodes[0]));
    if (wrong) throw new Error(`exhibit.together ${JSON.stringify(selectors)}: ${wrong.name} is named twice, has two finishes, changes its shape, or does not stand in the others' place`);
    if (shape === 'rod') {
      if (nodes.length > 1) throw new Error(`exhibit.together ${JSON.stringify(selectors)}: a rod stands for one part`);
      const { geometry } = nodes[0], bar = rod(readBufferView(buffer, geometry.position)), put = (values, itemSize, componentType) => {
        const bytes = Buffer.from(values.buffer), view = { byteOffset: end, count: values.length / itemSize, itemSize, componentType };
        added.push(bytes); end += bytes.length; return view;
      }, gap = (4 - end % 4) % 4;
      added.push(Buffer.alloc(gap)); end += gap;
      report.push({ parts: [nodes[0].name], triangles: (geometry.index || geometry.position).count / 3, kept: bar.index.length / 3, rod: true });
      geometry.position = put(bar.position, 3, 'float32'); geometry.normal = put(bar.normal, 3, 'float32'); geometry.index = put(bar.index, 1, 'uint32');
      if (geometry.uv) geometry.uv = put(new Float32Array(bar.position.length / 3 * 2), 2, 'float32');
      if (geometry.groups) geometry.groups = [{ start: 0, count: bar.index.length, materialIndex: geometry.groups[0].materialIndex }];
      done.set(nodes[0].name, 1); continue;
    }
    const own = [], position = [], normal = [], index = []; let base = 0;
    for (const [number, { geometry }] of nodes.entries()) {
      const at = readBufferView(buffer, geometry.position), count = at.length / 3;
      for (const value of at) position.push(value);
      for (const value of readBufferView(buffer, geometry.normal)) normal.push(value);
      if (geometry.index) for (const value of readBufferView(buffer, geometry.index)) index.push(base + value); else for (let i = 0; i < count; i++) index.push(base + i);
      for (let i = 0; i < count; i++) own.push(number);
      base += count;
    }
    const points = Float32Array.from(position), locks = new Uint8Array(base);
    for (let axis = 0; axis < 3; axis++) { let low = 0, high = 0; for (let i = 1; i < base; i++) { if (points[3 * i + axis] < points[3 * low + axis]) low = i; if (points[3 * i + axis] > points[3 * high + axis]) high = i; } locks[low] = locks[high] = 1; }
    const [kept, off] = simplify.simplifyWithAttributes(Uint32Array.from(index), points, 3, Float32Array.from(normal), 3, [.025, .025, .025], locks, Math.floor(index.length * ratio / 3) * 3, error, []);
    if (shading) {
      const sum = new Float64Array(3 * base);
      for (let i = 0; i < kept.length; i += 3) {
        const [a, b, c] = [kept[i], kept[i + 1], kept[i + 2]].map((v) => 3 * v), u = [0, 1, 2].map((k) => points[b + k] - points[a + k]), v = [0, 1, 2].map((k) => points[c + k] - points[a + k]);
        const across = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        for (const at of [a, b, c]) for (let k = 0; k < 3; k++) sum[at + k] += across[k];
      }
      for (let i = 0; i < 3 * base; i += 3) { const size = Math.hypot(sum[i], sum[i + 1], sum[i + 2]); if (size > 1e-12) for (let k = 0; k < 3; k++) normal[i + k] = sum[i + k] / size; }
    }
    const split = nodes.map(() => []), start = nodes.map((node, number) => own.indexOf(number));
    for (let i = 0; i < kept.length; i += 3) {
      const number = own[kept[i]];
      if (own[kept[i + 1]] !== number || own[kept[i + 2]] !== number) throw new Error('a thinned triangle spans two parts');
      for (let j = 0; j < 3; j++) split[number].push(kept[i + j] - start[number]);
    }
    for (const [number, node] of nodes.entries()) {
      if (!split[number].length) throw new Error(`${node.name} is gone at this ratio`);
      const bytes = Buffer.from(Uint32Array.from(split[number]).buffer), gap = (4 - end % 4) % 4;
      added.push(Buffer.alloc(gap), bytes); end += gap;
      node.geometry.index = { byteOffset: end, count: split[number].length, itemSize: 1, componentType: 'uint32' }; end += bytes.length;
      if (shading) {
        const count = node.geometry.normal.count, shaded = Buffer.from(Float32Array.from(normal.slice(3 * start[number], 3 * (start[number] + count))).buffer);
        added.push(shaded); node.geometry.normal = { byteOffset: end, count, itemSize: 3, componentType: 'float32' }; end += shaded.length;
      }
      if (node.geometry.groups) node.geometry.groups = [{ start: 0, count: split[number].length, materialIndex: node.geometry.groups[0].materialIndex }];
      done.set(node.name, 1);
    }
    report.push({ parts: nodes.map((node) => node.name), triangles: index.length / 3, kept: kept.length / 3, error: +off.toFixed(5) });
  }
  const whole = Buffer.concat([raw, ...added]), packed = zlib.gzipSync(whole, { level: 9 });
  fs.writeFileSync(file, packed);
  Object.assign(manifest.buffers.geometry, { byteLength: whole.length, compressedBytes: packed.length, sha256: sha(packed) });
  return { ratios: Object.fromEntries([...done.keys()].map((name) => [name, 1])), report };
}

async function exhibit({ key, project, source, folder }) {
  const { matches } = await import('./page/select.mjs');
  const wish = project.exhibit || {}, given = project.package.manifest, manifest = source.json(given), changes = [];
  const name = (slot) => manifest.materials[slot]?.name || '';
  const part = (node) => ({ name: node.name, group: node.group, materials: (node.materialIndices || [0]).map(name) });

  for (const material of manifest.materials) {
    const own = wish.materials?.[material.name], { finish } = material;
    if (!finish && !own) continue;
    delete material.finish;
    if (finish?.film) Object.assign(material, { baseColor: [...linear(finish.film.tint || '#d3dade'), 1], opacity: Math.max(.25, finish.film.wall ?? .3), transparent: true, depthWrite: false, metalness: 0, roughness: .3, transmission: 0 });
    Object.assign(material, own);
    changes.push(material.name);
  }
  for (const wanted of Object.keys(wish.materials || {})) if (!manifest.materials.some((material) => material.name === wanted)) throw new Error(`exhibit.materials names "${wanted}", which this package does not have`);
  // oneFinish: [[selectors, material], ...]   a part of two finishes in one of them, so that it can be thinned as one piece (steering's wheel plate and its edge)
  for (const [selectors, finish] of wish.oneFinish || []) for (const node of manifest.nodes) if (matches(selectors, part(node))) { const slot = manifest.materials.findIndex((material) => material.name === finish);
    if (slot < 0) throw new Error(`exhibit.oneFinish names "${finish}", which this package does not have`); Object.assign(node, { materialIndices: [slot] }); node.geometry.groups = [{ start: 0, count: node.geometry.index.count, materialIndex: 0 }]; changes.push(`${node.name}: ${finish}`); }
  const left = manifest.nodes.filter((node) => wish.leaveOut && matches(wish.leaveOut, part(node)));
  for (const node of left) { node.visible = false; delete node.initialTracks?.visible; }
  // Flat coordinates that only a finish of the page's own drew on are weight the room never uses.
  if (changes.length) for (const node of manifest.nodes) if (node.geometry.uv && !(node.materialIndices || [0]).some((slot) => manifest.materials[slot].procedural)) delete node.geometry.uv;

  const site = path.join(folder, 'site');
  fs.rmSync(folder, { recursive: true, force: true });
  source.copy([...source.files.keys()].filter((file) => /^(tools\/lod\/(glb\.mjs$|vendor\/)|vendor\/three\/0\.185\.0\/build\/|studio-(photo-materials|motion-runtime|steering-motion)\.js$)/.test(file)), site);
  fs.mkdirSync(path.join(site, 'tools/room-exhibits'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'tools/room-exhibits/export.mjs'), path.join(site, 'tools/room-exhibits/export.mjs'));
  // What export.mjs loads beside its libraries: the vine robot's finishes in the room's plain terms (exhibits made before it came do without).
  const plain = 'tools/vine-robot-20261223/room.mjs';
  if (fs.existsSync(path.join(ROOT, plain))) { fs.mkdirSync(path.join(site, path.dirname(plain)), { recursive: true }); fs.copyFileSync(path.join(ROOT, plain), path.join(site, plain)); }
  const at = path.posix.dirname(given);
  source.copy(['geometry', 'initialMotion'].map((buffer) => path.posix.join(at, manifest.buffers[buffer].url.split('?')[0])), site);
  const joined = wish.together ? await together(wish.together, manifest, part, matches, site, at) : null;
  const same = !changes.length && !left.length && !joined;
  const bytes = same ? source.read(given) : Buffer.from(JSON.stringify(manifest)), motion = path.join(site, 'assets/studio-motion');
  fs.mkdirSync(path.join(site, at), { recursive: true }); fs.writeFileSync(path.join(site, given), bytes);
  fs.writeFileSync(path.join(motion, 'index.json'), JSON.stringify({ release: project.package.manifest.split('/')[2], projects: { [key]: { manifest: path.posix.relative('assets/studio-motion', given), sha256: sha(bytes) } } }));

  const nodes = {};
  for (const node of manifest.nodes) { const rule = (wish.parts || []).find(([selectors]) => matches(selectors, part(node))); if (rule) nodes[node.name] = rule[1]; }
  Object.assign(nodes, joined?.ratios);
  const own = same && wish.ratio === undefined && !wish.parts && wish.maxError === undefined ? {} : { ratio: wish.ratio, nodes, maxError: wish.maxError, round: { position: 8192, normal: 256 }, source: { manifest: given, manifestSha256: source.sha(given), geometrySha256: source.json(given).buffers.geometry.sha256 } };
  const run = spawnSync(process.execPath, ['tools/room-exhibits/export.mjs', `--only=${key}`], { cwd: site, encoding: 'utf8', env: { ...process.env, ROOM_EXHIBIT_OWN: JSON.stringify(own) } });
  if (run.status) throw new Error(run.stderr || run.stdout);
  const made = JSON.parse(fs.readFileSync(path.join(site, `tools/room-exhibits/report-${key}.json`), 'utf8')).projects[key];
  const heaviest = {}; for (const { name: at, triangles } of made.primitives) heaviest[at] = (heaviest[at] || 0) + triangles;
  return { file: path.join(site, made.url), entry: { url: made.url, sha256: made.sha256, bytes: made.bytes, glbBytes: made.glbBytes, compression: 'gzip', triangles: made.triangles, bounds: made.bounds, frontYaw: made.frontYaw, source: made.source },
    meshes: made.meshes, sourceTriangles: made.sourceVisibleTriangles, plainFinishes: changes, leftOut: left.length, together: joined?.report, heaviest: Object.entries(heaviest).sort((a, b) => b[1] - a[1]).slice(0, 12) };
}
module.exports = { exhibit };
