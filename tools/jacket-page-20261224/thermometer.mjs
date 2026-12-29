// Draws the figure "How the temperature was read" with the page's own inspector in Chrome:
//
//   PLAYWRIGHT_MODULE=<path of playwright> node tools/jacket-page-20261224/thermometer.mjs [--out DIR] [--port 47334]
//
// It is written to assets/jacket-20270118/thermometer-at-the-outlet.webp and never overwrites it (assets/jacket-20261224 keeps the first one,
// whose thermometer was light grey); with --out it goes into DIR, for
// trying things out. Run provenance.mjs afterwards.
//
// Schematic: the thermometer (a plain pistol shape of no make, blank display, no hand), its distance to the outlet, the clear outlet,
// the sight line and the ring. The module is the page's model. The line runs along the outlet's axis, from where it comes out from
// behind the thermometer to the ends of the fins in the model; nothing stands in its way there. A real infrared thermometer reads a
// spot that grows with the distance; none is meant.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { moduleParts } from '../jacket-model-20261223/parts.mjs';
import { makePackage, toPackage, UNITS_PER_MM } from '../jacket-model-20261223/package.mjs';
import { SLOTS } from '../jacket-model-20261223/materials.mjs';
import { FRONT, Part, frame, rounded } from '../jacket-model-20261223/solids.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), option = (name, other) => { const i = process.argv.indexOf(name); return i < 0 ? other : process.argv[i + 1]; };
const TRIAL = option('--out'), PORT = Number(option('--port', 47334)), NAME = 'thermometer-at-the-outlet.webp', FILE = path.join(TRIAL ? path.resolve(TRIAL) : path.join(ROOT, 'assets/jacket-20270118'), NAME);
if (!TRIAL && fs.existsSync(FILE)) throw new Error(`${NAME} is there already`);
const SIZE = [1600, 1126], VIEW = [-0.62, -0.78, 0.34]; // (package axes, from the model towards the viewer)

// The outlet's axis, its mouth and the ends of the cold fins, millimetres in the CAD's axes (parts.mjs).
const AXIS = { y: 62.585, z: 71.825 }, FINS = -110, FRONT_END = -222, RING = 8;
// (the tour's own: project-model-tour-jacket-kit-20261224.js, 'Thermometer', in the yellow and black such tools commonly have)
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const paint = (name, color, roughness) => ({ label: name, material: { ...SLOTS.plasticBlack.material, name, baseColor: [...linear(color), 1], roughness } });
Object.assign(SLOTS, { gunShell: paint('Thermometer shell', '#e3ab14', 0.5), gunGrip: paint('Thermometer grip', '#222427', 0.78), gunNose: paint('Thermometer nose', '#17191b', 0.4) });
function thermometer() {
  const p = new Part(), { y, z } = AXIS, X = (v) => FRONT_END + v, F = { o: [X(0), y, z], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] };
  p.plate('gunShell', FRONT, [[X(-118), y - 13], [X(-112), y - 20], [X(-20), y - 20], [X(-9), y - 15], [X(-9), y + 15], [X(-20), y + 19], [X(-84), y + 24], [X(-114), y + 21], [X(-118), y + 14]], [], z - 17, z + 17, { breakTop: 3, breakBottom: 3 });
  p.turned('gunNose', F, [[0, -9.5], [16.5, -9.5], [17.5, -8], [17.5, -1.2], [16.3, 0], [10, 0], [9, -5], [0, -5]], { sides: 40 });
  p.turned('gunNose', F, [[0, -5], [7.4, -5], [6.2, -3.9], [0, -3.2]], { sides: 32 });
  p.plate('gunGrip', FRONT, [[X(-101), y - 18], [X(-124), y - 104], [X(-118), y - 111], [X(-84), y - 114], [X(-79), y - 108], [X(-66), y - 40], [X(-52), y - 18]], [], z - 14.5, z + 14.5, { breakTop: 3.4, breakBottom: 3.4 });
  p.plate('gunNose', FRONT, [[X(-62), y - 19], [X(-58), y - 34], [X(-63), y - 47], [X(-57), y - 45], [X(-51), y - 33], [X(-50), y - 19]], [], z - 5, z + 5, { breakTop: 1, breakBottom: 1 });
  // The blank display on the end that faces the user.
  p.plate('gunNose', frame([X(-118.2), y + 1, z], [0, 0, 1], [0, 1, 0]), rounded(-12, -10, 12, 11, 2, 3), [], 0, 0.7, { breakTop: 0.3 });
  return p;
}
const clear = { opacity: 0.17, transparent: true, depthWrite: false, doubleSide: false, surfaceDetail: undefined };
const pack = makePackage({ still: true, parts: [...moduleParts(), { name: 'Infrared thermometer, schematic', group: 'fixed', part: thermometer() }], camera: VIEW, tone: { printRed: clear }, source: { unitsPerMm: UNITS_PER_MM }, limitations: [] });
const spot = (x, a) => toPackage([x, AXIS.y + RING * Math.cos(a), AXIS.z + RING * Math.sin(a)]), marks = { line: [[FRONT_END + 14, AXIS.y, AXIS.z], [FINS - 0.4, AXIS.y, AXIS.z]].map(toPackage), ring: Array.from({ length: 73 }, (unused, i) => spot(FINS - 0.4, i * Math.PI / 36)) };

const page = `<!doctype html><meta charset="utf-8"><title>Thermometer</title><style>body{margin:0;background:#fff}canvas{display:block;width:1200px;height:800px}</style><canvas></canvas>
<script type="importmap">{"imports":{"three":"/vendor/three/0.185.0/build/three.module.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}</script>
<script type="module">
import { createStudioInspector } from '/studio-inspector.js';
const canvas = document.querySelector('canvas'), inspector = createStudioInspector({ canvas, manifestUrl: () => '/__model/${pack.manifestName}', transparentBackground: false, backgroundColor: 0xffffff, quality: 'high' });
// Drawn large, the marks over it, cut to the drawn part with a margin at the figure's proportions, and halved down to its size.
window.figure = async (marks, [W, H], margin) => { const loaded = await inspector.selectProject('jacket'); await loaded.whenMotionReady; inspector.reset({ camera: true }); const w = 5400, h = 3600; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; inspector.resize();
  let from = document.createElement('canvas'); from.width = w; from.height = h; const c = from.getContext('2d', { alpha: false }); await new Promise((done, fail) => requestAnimationFrame(() => { try { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(canvas, 0, 0, w, h); done(); } catch (e) { fail(e); } }));
  const v = inspector.getState().camera, s = (a, b) => a.map((x, i) => x - b[i]), d = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0), u = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], f = u(s(v.target, v.position)), r = u(x(f, v.up)), up = x(r, f), k = w * v.zoom / v.frameWidth, P = ([a, b, e]) => { const p = s([a, e, -b], v.target); return [w / 2 + d(p, r) * k, h / 2 - d(p, up) * k]; };
  const px = c.getImageData(0, 0, w, h).data, b = [w, h, 0, 0]; for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const i = 4 * (y * w + q); if (px[i] < 250 || px[i + 1] < 250 || px[i + 2] < 250) { if (q < b[0]) b[0] = q; if (q > b[2]) b[2] = q; if (y < b[1]) b[1] = y; if (y > b[3]) b[3] = y; } }
  let cw = (b[2] - b[0]) * (1 + 2 * margin), ch = (b[3] - b[1]) * (1 + 2 * margin); if (cw / ch > W / H) ch = cw * H / W; else cw = ch * W / H; const left = (b[0] + b[2] - cw) / 2, top = (b[1] + b[3] - ch) / 2, unit = cw / 1000;
  c.lineCap = 'round'; c.lineJoin = 'round'; for (const [color, more] of [['rgba(255,255,255,.95)', 3.2], ['#111316', 0]]) { c.strokeStyle = color; for (const [points, width] of [[marks.line, 1.5], [marks.ring, 2]]) { c.lineWidth = (width + more) * unit; c.beginPath(); points.map(P).forEach(([a, e], i) => (i ? c.lineTo(a, e) : c.moveTo(a, e))); c.stroke(); } }
  let sx = left, sy = top; while (cw > 2 * W) { const next = document.createElement('canvas'); next.width = Math.round(cw / 2); next.height = Math.round(ch / 2); const n = next.getContext('2d', { alpha: false }); n.fillStyle = '#fff'; n.fillRect(0, 0, next.width, next.height); n.imageSmoothingQuality = 'high'; n.drawImage(from, -sx / 2, -sy / 2, from.width / 2, from.height / 2); from = next; sx = sy = 0; cw = next.width; ch = next.height; }
  const to = document.createElement('canvas'); to.width = W; to.height = H; const t = to.getContext('2d', { alpha: false }); t.fillStyle = '#fff'; t.fillRect(0, 0, W, H); t.imageSmoothingQuality = 'high'; t.drawImage(from, -sx * W / cw, -sy * H / ch, from.width * W / cw, from.height * H / ch);
  const blob = await new Promise((done) => to.toBlob(done, 'image/webp', 0.92)), sent = await fetch('/__save', { method: 'POST', body: blob }); if (!sent.ok) throw new Error('not saved'); return { bytes: blob.size }; };
window.ready = true;
</script>`;
const mime = { js: 'text/javascript', json: 'application/json' };
const server = http.createServer(async (request, response) => {
  try {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (request.method === 'POST' && name === '/__save') { const bytes = []; for await (const b of request) bytes.push(b); fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, Buffer.concat(bytes), { flag: TRIAL ? 'w' : 'wx' }); return void response.end('ok'); }
    if (name === '/') return void response.setHeader('content-type', 'text/html').end(page);
    const model = name.match(/^\/__model\/([\w.-]+)$/), file = path.resolve(ROOT, `.${name}`); if (!model && !file.startsWith(ROOT + path.sep)) throw new Error(name);
    const bytes = model ? pack.files.find((f) => f.name === model[1]).bytes : fs.readFileSync(file); response.setHeader('content-type', mime[name.split('.').pop()] || 'application/octet-stream'); response.end(bytes);
  } catch { response.statusCode = 404; response.end(); }
});
await new Promise((done) => server.listen(PORT, '127.0.0.1', done));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright'), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errors = []; let saved = null;
try {
  const tab = await browser.newPage({ viewport: { width: 1920, height: 1280 }, deviceScaleFactor: 1 }); tab.on('pageerror', (e) => errors.push(e.message)); tab.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  await tab.goto(`http://127.0.0.1:${PORT}/`); await tab.waitForFunction('window.ready', null, { timeout: 60000 });
  saved = await tab.evaluate((a) => figure(...a), [marks, SIZE, 0.03]);
} finally { await browser.close(); server.close(); }
console.log(JSON.stringify({ file: FILE, saved, errors })); if (errors.length) process.exit(1);
