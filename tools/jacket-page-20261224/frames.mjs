// Draws the jA/Cket project's animation frames from its published model, on white, with the page's own inspector in Chrome:
//
//   PLAYWRIGHT_MODULE=<path of playwright> node tools/jacket-page-20261224/frames.mjs <work folder> [--only card,detail,anchors] [--port 47333]
//        [--pick "progress,x,y;..."]   only says which part, and which point of it, lies at a place of the picture (0 to 1)
//
// card     card/NNN.webp      150 frames of 640 x 427 for the homepage card, frame i at progress i / 149, meant for 60 frames a second
// detail   detail/NNN.webp    121 frames of 1280 x 854 for the project page's story, frame i at progress i / 120
// anchors  anchors.json       where each step's named part is in every detail frame, what the eye meets there, and the rough
//                             occupied areas of each step (the form of assets/detail-callouts-20261028/anchors.*.json)
//
// The camera is the model's own and stands still in every frame; the motion is the published one, sample for sample. Every picture
// is drawn at twice its size and halved, as the covers were (tools/jacket-model-20261223/pictures.mjs), so the radiator's fins stay
// even. pack.py turns the work folder into assets. Own server (127.0.0.1) and own browser profile; both end with the run.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const option = (name, other) => { const i = process.argv.indexOf(name); return i < 0 ? other : process.argv[i + 1]; };
const OUT = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : null;
if (!OUT) throw new Error('Usage: frames.mjs <work folder> [--only card,detail,anchors] [--port N]');
const PORT = Number(option('--port', 47333)), ONLY = option('--only', 'card,detail,anchors').split(',');
export const CARD = 150, DETAIL = 121;

const page = `<!doctype html><meta charset="utf-8"><title>Jacket frames</title><style>body{margin:0;background:#fff}canvas{display:block;width:900px;height:600px}</style><canvas></canvas>
<script type="importmap">{"imports":{"three":"/vendor/three/0.185.0/build/three.module.js","three/addons/":"/vendor/three/0.185.0/examples/jsm/"}}</script>
<script type="module">
import { createStudioInspector } from '/studio-inspector.js';
import { projectMotionLabels } from '/project-motion-labels.js';
import { projectMotionNotes } from '/project-motion-notes.js';
const canvas = document.querySelector('canvas');
const inspector = createStudioInspector({ canvas, transparentBackground: false, backgroundColor: 0xffffff, quality: 'high' });
window.open3d = async () => { const loaded = await inspector.selectProject('jacket'); await loaded.whenMotionReady; if (!inspector.getState().motionReady) throw new Error('no motion'); inspector.reset({ camera: true }); inspector.setProgress(0); return inspector.getState().camera; };
const size = (w, h) => { const k = Math.min(devicePixelRatio || 1, 2); canvas.style.width = w / k + 'px'; canvas.style.height = h / k + 'px'; inspector.resize(); };
const big = document.createElement('canvas'), small = document.createElement('canvas'), B = big.getContext('2d', { alpha: false }), S = small.getContext('2d', { alpha: false });
window.frame = async (name, p, w, h) => { inspector.setProgress(p); await new Promise((done, fail) => requestAnimationFrame(() => { try { B.fillStyle = '#fff'; B.fillRect(0, 0, 2 * w, 2 * h); B.drawImage(canvas, 0, 0, 2 * w, 2 * h); done(); } catch (e) { fail(e); } }));
  S.imageSmoothingEnabled = true; S.imageSmoothingQuality = 'high'; S.drawImage(big, 0, 0, w, h); const blob = await new Promise((r) => small.toBlob(r, 'image/webp', 0.87)); if (!blob) throw new Error('encoding'); const sent = await fetch('/__save/' + name, { method: 'POST', body: blob }); if (!sent.ok) throw new Error(name); return blob.size; };
window.frames = async (folder, count, from, to, w, h) => { size(2 * w, 2 * h); big.width = 2 * w; big.height = 2 * h; small.width = w; small.height = h; let bytes = 0; for (let i = from; i < to; i++) bytes += await frame(folder + '/' + String(i).padStart(3, '0') + '.webp', i / (count - 1), w, h); return bytes; };
window.anchors = async (count) => { size(640, 427); const steps = projectMotionNotes.jacket.steps, labels = projectMotionLabels.jacket, points = [], seen = [], masks = steps.map(() => Array(24).fill(0));
  for (let i = 0; i < count; i++) { const p = i / (count - 1); inspector.setProgress(p); await new Promise((r) => requestAnimationFrame(() => r())); let stage = 0; for (let j = 1; j < steps.length; j++) if (p + 1e-5 >= steps[j].at) stage = j;
    for (const r of inspector.projectRegions()) { const x0 = Math.max(0, Math.floor(r.x * 32)), x1 = Math.min(31, Math.floor((r.x + r.width) * 32)), y0 = Math.max(0, Math.floor(r.y * 24)), y1 = Math.min(23, Math.floor((r.y + r.height) * 24)); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) masks[stage][y] = (masks[stage][y] | (1 << x)) >>> 0; }
    const a = inspector.projectAnchor(labels[stage].target); points.push(a && { x: +a.x.toFixed(6), y: +a.y.toFixed(6) }); const hit = a && inspector.pickPoint(a.x, a.y); seen.push({ i, stage, wanted: labels[stage].target, x: a?.x, y: a?.y, hit: hit?.name ?? null, group: hit?.group ?? null, through: hit?.through }); }
  return { aspect: 640 / 427, points, masks, seen, steps: steps.map((s) => s.at) }; };
window.pick = (p, spots) => { inspector.setProgress(p); return spots.map(([x, y]) => inspector.pickPoint(x, y)); };
window.ready = true;
</script>`;
const mime = { js: 'text/javascript', json: 'application/json', webp: 'image/webp' };
const server = http.createServer(async (request, response) => {
  try {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (request.method === 'POST' && /^\/__save\/(card|detail)\/\d{3}\.webp$/.test(name)) { const bytes = []; for await (const b of request) bytes.push(b); const file = path.join(OUT, name.slice(8)); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.concat(bytes)); return void response.end('ok'); }
    if (name === '/') return void response.setHeader('content-type', 'text/html').end(page);
    const file = path.resolve(ROOT, `.${name}`); if (!file.startsWith(ROOT + path.sep)) throw new Error(name);
    const bytes = fs.readFileSync(file); response.setHeader('content-type', mime[name.split('.').pop()] || 'application/octet-stream'); response.end(bytes);
  } catch { response.statusCode = 404; response.end(); }
});
await new Promise((done) => server.listen(PORT, '127.0.0.1', done));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] }), errors = [], report = { chrome: browser.version() };
try {
  const tab = await browser.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 1 });
  tab.on('pageerror', (e) => errors.push(e.message)); tab.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errors.push(m.text()); });
  await tab.goto(`http://127.0.0.1:${PORT}/`); await tab.waitForFunction('window.ready', null, { timeout: 60000 });
  report.camera = await tab.evaluate(() => open3d());
  report.gpu = await tab.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER); });
  fs.mkdirSync(OUT, { recursive: true });
  const picks = option('--pick'); if (picks) { for (const [p, x, y] of picks.split(';').map((t) => t.split(',').map(Number))) console.log(p, x, y, JSON.stringify(await tab.evaluate((a) => pick(...a), [p, [[x, y]]]))); ONLY.length = 0; }
  if (ONLY.includes('anchors')) { const a = await tab.evaluate((n) => anchors(n), DETAIL); fs.writeFileSync(path.join(OUT, 'anchors.json'), JSON.stringify(a)); }
  for (const [kind, count, w, h] of [['card', CARD, 640, 427], ['detail', DETAIL, 1280, 854]]) if (ONLY.includes(kind)) {
    let bytes = 0; for (let i = 0; i < count; i += 30) bytes += await tab.evaluate((a) => frames(...a), [kind, count, i, Math.min(count, i + 30), w, h]); report[kind] = { count, width: w, height: h, bytes };
  }
} finally { await browser.close(); server.close(); }
const file = path.join(OUT, 'report.json'), before = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
fs.writeFileSync(file, JSON.stringify({ ...before, ...report, errors }, null, 1)); console.log(JSON.stringify({ ...report, camera: undefined, errors })); if (errors.length) process.exit(1);
