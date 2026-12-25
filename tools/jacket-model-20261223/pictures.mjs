// Draws the project's pictures from the model, on white, with the page's own inspector in Chrome:
//
//   PLAYWRIGHT_MODULE=<path of playwright> node tools/jacket-model-20261223/pictures.mjs [--out DIR] [--port 47332] [--only cover,module,waterblock,flow,width] [--png]
//
// Without --out the covers go to assets/editorial/jacket-20261223/ and the figures to assets/jacket-20261223/, each with a
// provenance.json; files already there are never overwritten. Run build.mjs first: covers and figure 4 are drawn from its package.
// With --out everything is drawn from the shapes as they are now, for trying things out.
//
// cover       jacket-wide-{480,960,1200,1800}.webp: the published package at progress 0 (the page's frame 0)
// module      figure 2: the module lying on its board, seen from the outlet's side
// waterblock  figure 3: cover, O-ring, base and the four Peltier modules along their axis; the O-ring as it comes, round
// flow        figure 4: the closed module with the water's and the cold air's path, dashed where the path runs inside a part, and
//             the warm air that leaves the radiator
// width       figure 8: the earlier and the final layout from the front, at one scale
//
// Its own server (127.0.0.1) and its own browser profile; both end with it. --png also keeps a large PNG of each picture for checking.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { moduleParts, waterblockParts, modulePaths } from './parts.mjs';
import { makePackage, toPackage, turn, UNITS_PER_MM } from './package.mjs';
import { published } from './build.mjs';
import { createHash } from 'node:crypto';
import { add, at, length, mul, route, sub, unit } from './solids.mjs';
import { EVEN_BOARD } from './materials.mjs';
import { CAMERA } from './motion.mjs';
import { readPackage, tree, reaches } from './check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), option = (name, other) => { const i = process.argv.indexOf(name); return i < 0 ? other : process.argv[i + 1]; };
const TRIAL = option('--out'), PORT = Number(option('--port', 47332)), KEEP = process.argv.includes('--png'), only = option('--only', 'cover,module,waterblock,flow,width').split(',');
const COVERS = 'assets/editorial/jacket-20261223', FIGURES = 'assets/jacket-20261223', folderOf = (name) => (TRIAL ? path.resolve(TRIAL) : path.join(ROOT, name.startsWith('jacket-wide-') ? COVERS : FIGURES));
const MODEL = TRIAL ? null : `studio-motion/jacket-20261223/${readPackage().name}`; // (throws if build.mjs has not run)

// ---- the packages behind the figures ----
const still = (more) => makePackage({ still: true, source: { unitsPerMm: UNITS_PER_MM }, limitations: [], ...more }), packages = new Map(), use = (name, pack) => { packages.set(name, pack); return `/__model/${name}/${pack.manifestName}`; };
const APART = { cover: [0, 98, 0], ring: [0, 54, 0], base: [0, 0, 0], peltier: [0, -78, 0] }, FRONT_WIDTH = 4.6;
// What the tool changes on the page's stage for a figure (never for the covers, which are the page's own first frame): a finer shadow
// map; in figure 3 no cast shadows, which would fall far from the parts that cast them; and for two views the inspector's studio
// turned round the model. The lights and the exposure stay the cover's. Flat faces mirror one place of that studio: seen square on
// (figure 8) its bright side, and black turns grey; from figure 2's side its ceiling lamps, and the aluminum turns white. Turned,
// they mirror its darker sides, as they do from the cover's direction.
const STAGE = { shadow: 4096 }, APART_STAGE = { shadow: 0 }, BOARD_STAGE = { ...STAGE, surroundings: [0.5, 0, 0] }, FRONT_STAGE = { ...STAGE, surroundings: [0, Math.PI / 2, 0] };

// ---- figure 4: the paths, and which stretches of them can be seen ----
function flowLines() {
  const { water, air } = modulePaths(), back = unit([CAMERA[0], CAMERA[2], -CAMERA[1]]); // (towards the camera, in the CAD's axes)
  const walls = moduleParts().filter((p) => !/^(Hose|Water,)/.test(p.name)).map(({ part, pivot }) => { const P = [], I = []; for (const s of part.slots.values()) { const b = P.length / 3; for (let i = 0; i < s.position.length; i += 3) P.push(...(pivot ? at(pivot, ...s.position.slice(i, i + 3)) : s.position.slice(i, i + 3))); for (const v of s.index) I.push(b + v); } return tree(P, I); });
  const seen = (p) => !walls.some((w) => reaches(w, add(p, mul(back, 0.05)), add(p, mul(back, 700)))), fine = (p, step = 1.5) => { const out = [p[0]]; for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.ceil(length(sub(p[i], p[i - 1])) / step)); for (let k = 1; k <= n; k++) out.push(add(p[i - 1], mul(sub(p[i], p[i - 1]), k / n))); } return out; };
  // Short gaps (a clamp, a screw) do not break a line that can be seen on both sides of them, nor the other way round.
  const stretches = (path, gap) => { const pts = fine(path), flags = pts.map(seen), run = []; for (let i = 0; i < pts.length; i++) if (run.length && run.at(-1).on === flags[i]) run.at(-1).n++; else run.push({ on: flags[i], n: 1 }); for (let i = 1; i < run.length - 1; i++) if (run[i].n * 1.5 < gap) { run[i - 1].n += run[i].n + run[i + 1].n; run.splice(i, 2); i = Math.max(0, i - 2); } let k = 0; return run.map(({ on, n }) => { const s = pts.slice(Math.max(0, k - 1), k + n); k += n; return { on, points: s.map(toPackage) }; }); };
  // Far to near: where one hose passes in front of another, its line does too.
  const lines = [
    { kind: 'water', parts: stretches([[2, 146.5, 33.825], ...water.pumpToBlock, ...route([water.pumpToBlock.at(-1), [-100, 95.9, 71.825], [-20, 95.9, 71.825], [-20, 122.9, 71.825]], 6, 15).slice(1)], 26), arrows: [0.33, 0.8] },
    { kind: 'water', parts: stretches([[96, 146.5, 101.825], ...water.radiatorToPump, [10, 146.5, 30]], 26), arrows: [0.55] },
    { kind: 'water', parts: stretches([...water.blockToRadiator, [96, 146.5, 41.825]], 26), arrows: [0.68] },
  ];
  // The air's line is drawn 36 mm nearer the viewer than the middle of the fins, so that it runs over the duct, not over the waterblock.
  lines.push({ kind: 'air', parts: stretches(air.cold.map(([x, y, z], i) => [i === air.cold.length - 1 ? x - 46 : x, i ? y : y - 52, z + 36]), 14), arrows: [0.12, 0.62, 1] });
  // The radiator's own air, pushed through it by its two fans: one arrow for each, out of the core.
  for (const y of [77, -43]) lines.push({ kind: 'air', parts: [{ on: true, points: [[118, y, 71.825], [196, y, 71.825]].map(toPackage) }], arrows: [1] });
  const labels = [['Water', 'water', [-118, 164, 71.825], 'right'], ['Air', 'air', [-212, 40, 107.825], 'center'], ['Warm air', 'air', [207, 77, 71.825], 'left']].map(([text, kind, p, align]) => ({ text, kind, at: toPackage(p), align }));
  return { lines, labels };
}

const page = `<!doctype html><meta charset="utf-8"><title>Jacket pictures</title><style>body{margin:0;background:#fff}canvas{display:block}</style><canvas></canvas>
<script type="importmap">{"imports":{"three":"/vendor/three/0.185.0/build/three.module.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}</script>
<script type="module">
import { createStudioInspector } from '/studio-inspector.js';
const canvas = document.querySelector('canvas'); let inspector = null;
for (const [family, weight, file] of [['Inter', 500, 'Inter-500'], ['Inter Tight', 600, 'InterTight-600']]) { const f = new FontFace(family, 'url(/assets/fonts/' + file + '.woff2)', { weight }); await f.load(); document.fonts.add(f); }
window.open3d = async (url, w, h, stage = {}) => { inspector?.dispose(); canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; inspector = createStudioInspector({ canvas, manifestUrl: () => url, transparentBackground: false, backgroundColor: 0xffffff, quality: 'high', beforeRender: ({ scene, renderer }) => { if (stage.surroundings) scene.environmentRotation.set(...stage.surroundings); if (stage.shadow === 0) scene.traverse((o) => { if (o.isDirectionalLight) o.castShadow = false; }); if (stage.shadow) scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow && o.shadow.mapSize.x !== stage.shadow) { o.shadow.map?.dispose(); o.shadow.map = null; o.shadow.mapSize.set(stage.shadow, stage.shadow); renderer.shadowMap.needsUpdate = true; } }); return false; } });
  const loaded = await inspector.selectProject('jacket'); await loaded.whenMotionReady; inspector.reset({ camera: true }); inspector.setProgress(0); };
window.draw = async (w, h) => { const k = Math.min(devicePixelRatio || 1, 2); canvas.style.width = w / k + 'px'; canvas.style.height = h / k + 'px'; inspector.resize(); const out = document.createElement('canvas'), c = out.getContext('2d', { alpha: false }); out.width = w; out.height = h;
  await new Promise((done, fail) => requestAnimationFrame(() => { try { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(canvas, 0, 0, w, h); done(); } catch (e) { fail(e); } })); return out; };
// Where a point of the package falls in a picture w wide (the inspector's camera is orthographic here).
window.projector = (w, h) => { const v = inspector.getState().camera, s = (a, b) => a.map((x, i) => x - b[i]), d = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0), u = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = u(s(v.target, v.position)), r = u(x(f, v.up)), up = x(r, f), k = w * v.zoom / v.frameWidth; return ([a, b, c]) => { const p = s([a, c, -b], v.target); return [w / 2 + d(p, r) * k, h / 2 - d(p, up) * k]; }; };
window.inspectorWidth = () => inspector.getState().camera.frameWidth;
window.bounds = (out) => { const { width: w, height: h } = out, px = out.getContext('2d').getImageData(0, 0, w, h).data, b = [w, h, 0, 0]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = 4 * (y * w + x); if (px[i] < 250 || px[i + 1] < 250 || px[i + 2] < 250) { if (x < b[0]) b[0] = x; if (x > b[2]) b[2] = x; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y; } } return b; };
window.keep = async (name, out, type, quality) => { const blob = await new Promise((r) => out.toBlob(r, type, quality)); const sent = await fetch('/__save/' + name, { method: 'POST', body: blob }); if (!sent.ok) throw new Error(name); return { name, width: out.width, height: out.height, bytes: blob.size }; };
// Drawn at twice the size and halved: the radiator's fins stay even in the small files.
window.half = (from) => { const to = document.createElement('canvas'); to.width = from.width / 2; to.height = from.height / 2; const c = to.getContext('2d', { alpha: false }); c.imageSmoothingQuality = 'high'; c.drawImage(from, 0, 0, to.width, to.height); return to; };
// Cuts a picture to what is drawn plus a margin and scales it to the asked width (halving steps keep thin lines clean).
window.fit = (out, width, margin) => { const b = bounds(out), m = margin * (b[2] - b[0]); let x = Math.max(0, b[0] - m), y = Math.max(0, b[1] - m), w = Math.min(out.width, b[2] + m) - x, h = Math.min(out.height, b[3] + m) - y, from = document.createElement('canvas'); from.width = Math.round(w); from.height = Math.round(h); const c = from.getContext('2d', { alpha: false }); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(out, -x, -y);
  while (from.width > 2 * width) { const next = document.createElement('canvas'); next.width = Math.round(from.width / 2); next.height = Math.round(from.height / 2); const n = next.getContext('2d', { alpha: false }); n.imageSmoothingQuality = 'high'; n.drawImage(from, 0, 0, next.width, next.height); from = next; }
  const to = document.createElement('canvas'); to.width = width; to.height = Math.round(from.height * width / from.width); const t = to.getContext('2d', { alpha: false }); t.imageSmoothingQuality = 'high'; t.drawImage(from, 0, 0, to.width, to.height); return to; };
window.flow = (out, { lines, labels }, colors) => { const c = out.getContext('2d'), P = projector(out.width, out.height), unit = out.width / 1000; c.lineCap = 'round'; c.lineJoin = 'round';
  const drawn = lines.map((l) => ({ ...l, parts: l.parts.map((p) => ({ on: p.on, points: p.points.map(P) })) })), trace = (p) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); }, wide = (l) => (l.kind === 'water' ? 3.2 : 2.6) * unit;
  const spot = (l, t) => { const p = l.parts.flatMap((q) => q.points), run = [0]; for (let i = 1; i < p.length; i++) run.push(run[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const s = t * run.at(-1); let i = run.findIndex((v) => v >= s - 1e-6); if (i < 1) i = 1; const back = Math.max(0, run.findIndex((v) => v >= run[i] - 6 * unit)), a = p[Math.min(back, i - 1)]; return { x: p[i][0], y: p[i][1], a: Math.atan2(p[i][1] - a[1], p[i][0] - a[0]) }; };
  const head = (l, t, grow) => { const { x, y, a } = spot(l, t), s = (l.kind === 'water' ? 11 : 10) * unit; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(s * 0.72, 0); c.lineTo(-s * 0.62, s * 0.62); c.lineTo(-s * 0.36, 0); c.lineTo(-s * 0.62, -s * 0.62); c.closePath(); if (grow) { c.lineWidth = grow; c.stroke(); } c.fill(); c.restore(); };
  for (const l of drawn) for (const pass of ['halo', 'ink']) { const halo = pass === 'halo'; c.strokeStyle = c.fillStyle = halo ? 'rgba(255,255,255,.92)' : colors[l.kind]; for (const p of l.parts) { if (halo && !p.on) c.strokeStyle = 'rgba(255,255,255,.72)'; else if (halo) c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = wide(l) * (p.on ? 1 : 0.8) + (halo ? (l.kind === 'water' && p.on ? 1.8 : 3) * unit : 0); c.setLineDash(p.on || halo ? [] : [6.4 * unit, 6 * unit]); trace(p.points); c.stroke(); } c.setLineDash([]); c.strokeStyle = c.fillStyle; for (const t of l.arrows) head(l, t, halo ? 4 * unit : 0); }
  // The words are 11 px or more where the page shows the picture 248 px wide (a 320 px phone).
  c.font = '500 ' + 25 * unit + 'px Inter'; c.textBaseline = 'middle'; for (const { text, kind, at, align } of labels) { const [x, y] = P(at); c.textAlign = align; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5 * unit; c.strokeText(text, x, y); c.fillStyle = colors[kind]; c.fillText(text, x, y); } };
window.widths = (left, right, layouts, mm) => { // two pictures of one scale, each with a dimension line under it
  const gap = 0.055 * left.width, b = [bounds(left), bounds(right)], top = Math.min(b[0][1], b[1][1]), low = Math.max(b[0][3], b[1][3]), w = b.map((q) => q[2] - q[0]), text = 34.5 * mm, H = low - top + 84 * mm, out = document.createElement('canvas'); out.width = Math.round(w[0] + w[1] + gap + 24 * mm); out.height = Math.round(H + 14 * mm); const c = out.getContext('2d', { alpha: false }); c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height); let x = 12 * mm;
  [left, right].forEach((p, i) => { c.drawImage(p, b[i][0], top, w[i] + 1, low - top + 1, x, 6 * mm, w[i] + 1, low - top + 1); const y = 6 * mm + low - top + 30 * mm, e = x + w[i]; c.strokeStyle = c.fillStyle = '#111316'; c.lineWidth = 1.5 * mm; c.beginPath(); c.moveTo(x, y); c.lineTo(e, y); for (const q of [x, e]) { c.moveTo(q, y - 16 * mm); c.lineTo(q, y + 7 * mm); } c.stroke(); for (const [q, s] of [[x, 1], [e, -1]]) { c.beginPath(); c.moveTo(q, y); c.lineTo(q + s * 11 * mm, y - 3.6 * mm); c.lineTo(q + s * 11 * mm, y + 3.6 * mm); c.closePath(); c.fill(); }
    c.font = '600 ' + text + 'px "Inter Tight"'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText(layouts[i], (x + e) / 2, y + 12 * mm); x = e + gap; }); return { out, w }; };
window.ready = true;
</script>`;
const mime = { js: 'text/javascript', json: 'application/json', webp: 'image/webp', woff2: 'font/woff2' }, saved = [];
const server = http.createServer(async (request, response) => {
  try {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (request.method === 'POST' && /^\/__save\/[\w-]+\.(webp|png)$/.test(name)) { const bytes = []; for await (const b of request) bytes.push(b); const file = path.join(folderOf(path.basename(name)), path.basename(name)); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.concat(bytes), { flag: TRIAL ? 'w' : 'wx' }); return void response.end('ok'); }
    if (name === '/') return void response.setHeader('content-type', 'text/html').end(page);
    const model = name.match(/^\/__model\/([\w-]+)\/([\w.-]+)$/), file = path.resolve(ROOT, `.${name}`); if (!model && !file.startsWith(ROOT + path.sep)) throw new Error(name);
    const bytes = model ? packages.get(model[1]).files.find((f) => f.name === model[2]).bytes : fs.readFileSync(file); response.setHeader('content-type', mime[name.split('.').pop()] || 'application/octet-stream'); response.end(bytes);
  } catch { response.statusCode = 404; response.end(); }
});
await new Promise((done) => server.listen(PORT, '127.0.0.1', done));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright'), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errors = [];
try {
  const tab = await browser.newPage({ viewport: { width: 1920, height: 1280 }, deviceScaleFactor: 1 }); tab.on('pageerror', (e) => errors.push(e.message)); tab.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  await tab.goto(`http://127.0.0.1:${PORT}/`); await tab.waitForFunction('window.ready', null, { timeout: 60000 });
  const wanted = (name) => only.includes(name), note = (r) => saved.push(...[r].flat());
  const main = TRIAL ? use('main', published()) : `/assets/${MODEL}`, front = (layout) => still({ parts: moduleParts(layout), camera: turn([0, 0, 1]), frameWidth: FRONT_WIDTH, flat: { wood: EVEN_BOARD } });
  if (wanted('cover')) note(await tab.evaluate(async ([url]) => { await open3d(url, 900, 600); const out = []; for (const w of [480, 960, 1200, 1800]) out.push(await keep(`jacket-wide-${w}.webp`, half(await draw(2 * w, w * 4 / 3)), 'image/webp', w > 1280 ? 0.94 : 0.9)); return out; }, [main]));
  const single = (name, url, width, margin, more = {}) => tab.evaluate(async ([name, url, width, margin, png, more]) => { await open3d(url, 1200, 800, more.stage); const big = await draw(...(more.draw || [3600, 2400])); if (more.lines) flow(big, more.lines, more.colors); const out = [], cut = fit(big, width, margin); out.push(await keep(`${name}.webp`, cut, 'image/webp', 0.92)); if (png) await keep(`${name}-large.png`, fit(big, 2400, margin), 'image/png'); return out; }, [name, url, width, margin, KEEP, more]);
  if (wanted('module')) note(await single('module-on-its-board', use('module', still({ parts: moduleParts(), camera: turn([-0.82, 0.72, 0.42]), sky: turn([0, 0, 1]) })), 1600, 0.03, { stage: BOARD_STAGE }));
  if (wanted('waterblock')) note(await single('waterblock-apart', use('waterblock', still({ parts: waterblockParts(), camera: [0.5, -0.72, 0.62], apart: APART })), 1200, 0.05, { stage: APART_STAGE }));
  if (wanted('flow')) note(await single('water-and-air', main, 1600, 0.02, { stage: STAGE, draw: [5400, 3600], lines: flowLines(), colors: { water: '#33677f', air: '#555d64' } }));
  if (wanted('width')) {
    const urls = [use('earlier', front('earlier')), use('final', front('compact'))];
    note(await tab.evaluate(async ([urls, png, mm, frame, stage]) => { const two = []; for (const u of urls) { await open3d(u, 1200, 800, stage); two.push(await draw(3600, 2400)); } const scale = 3600 / inspectorWidth(); if (Math.abs(inspectorWidth() - frame) > 1e-6) throw new Error('the two views differ in scale'); const { out, w } = widths(two[0], two[1], ['371 mm', '310 mm'], scale * mm); const measured = w.map((v) => v / scale / mm), r = [{ ...(await keep('width-before-after.webp', fit(out, 1600, 0.012), 'image/webp', 0.92)), measuredMm: measured.map((v) => +v.toFixed(1)) }]; if (png) await keep('width-before-after-large.png', out, 'image/png'); return r; }, [urls, KEEP, UNITS_PER_MM, FRONT_WIDTH, FRONT_STAGE]));
  }
} finally { await browser.close(); server.close(); }
if (!TRIAL && !errors.length) {
  const sha = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex'), manifest = path.join(ROOT, 'assets', MODEL), record = (folder, note, about) => { const list = saved.filter((s) => folderOf(s.name) === path.join(ROOT, folder)); if (list.length) fs.writeFileSync(path.join(ROOT, folder, 'provenance.json'), JSON.stringify({ date: new Date().toLocaleDateString('sv'), generator: 'tools/jacket-model-20261223/pictures.mjs', model: { manifest: `assets/${MODEL}`, sha256: sha(manifest) }, note, pictures: list.map(({ name, ...rest }) => ({ name, ...rest, sha256: sha(path.join(ROOT, folder, name)), ...(about[name] ? { about: about[name] } : {}) })) }, null, 2) + '\n', { flag: 'wx' }); };
  const DRAWN = 'Renders of the module as drawn in its CAD, not photographs; the built one does not match the CAD in every part. What is from the CAD, simplified or schematic: tools/jacket-model-20261223/README.md.';
  record(COVERS, `${DRAWN} The published model at progress 0, the first frame of the page\'s animation.`, {});
  record(FIGURES, DRAWN, {
    'module-on-its-board.webp': 'The closed module lying on its board, seen from the outlet\'s side. Lights and exposure are the cover\'s; the surroundings that the metal mirrors are turned round the model for this view.',
    'waterblock-apart.webp': 'Waterblock cover with its twelve screws, O-ring, base and the four Peltier modules, moved apart along their common axis. The O-ring is drawn round, as it is before it is pressed into the groove; the groove gives it the rounded square it has in the closed module and in the page\'s animation. The ports show the ridges of a G1/4 thread as plain rings, without its slope. The Peltier modules\' leads and the shadows that the parts would cast on each other are left out. The distances are for the picture only.',
    'water-and-air.webp': 'Direction only, not a computed flow. Water: the centre lines of the hoses; in the waterblock one line stands for the 16 channels, and the line stops just inside the pump and the radiator. Air: one line from below the lower fan, through the duct and along the cold fins to the outlet. Warm air: two arrows for what the radiator\'s fans push out through the radiator. No temperature is meant. Dashed where the path runs inside a part or behind one.',
    'width-before-after.webp': 'Front views of the earlier and the final layout at one scale. The widths are those of the CAD (371 and 310 mm); measuredMm is what the pictures themselves measure. The earlier layout\'s own duct and fan bracket are plain shapes read from its CAD. Lights and exposure are the cover\'s; the surroundings that the metal mirrors are turned round the model for this view.',
  });
}
console.log(JSON.stringify({ model: MODEL, saved, errors }, null, 1)); if (errors.length) process.exit(1);
