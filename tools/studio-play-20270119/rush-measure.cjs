// How fast the three races look: how far the picture of the road moves from one frame to the next (1/60 s) at fixed places of the screen, and how much is to be seen of it.
// PLAYWRIGHT_MODULE=... node rush-measure.cjs [out.json] [game ...]     ROOT=<another checkout> measures that one; SHARES=0.1,0.4,... at these shares of the lap instead of at moments (for two checkouts whose course has not the same size)
// flow: CSS pixels a frame of the ground's own point under that place, worked out from the camera of two frames. seen: how much the picture changes there from one frame to the next (mean
// difference of brightness, 0 to 255, over a patch of 9 % of the width), so a road that moves fast but shows nothing scores low.
const path = require('node:path'), fs = require('node:fs'), ROOT = process.env.ROOT || path.resolve(__dirname, '../..'), { bench } = require(path.join(ROOT, 'tools/play-tests/browser.cjs'));
const [out, ...only] = process.argv.slice(2);
// moments in seconds of a run by the game's own bot
const GAMES = { brakeSim: [4, 8, 12, 20, 24, 40], steering: [2.5, 6, 11, 17, 30], drive: [4, 6.5, 9, 14, 20] };
const SIZES = { desk: { width: 1440, height: 900 }, phone: { width: 390, height: 844, touch: true, scale: 2 } };
// share of the width and height: on the road a good way ahead, beside the car, at the lower edge (left of the car, where no interface stands)
const PLACES = { desk: { ahead: [0.40, 0.60], beside: [0.27, 0.72], edge: [0.27, 0.95], verge: [0.10, 0.60] }, phone: { ahead: [0.36, 0.47], beside: [0.10, 0.58], edge: [0.10, 0.655], verge: [0.06, 0.48] } };
(async () => {
  const lab = await bench(), all = [];
  try {
    for (const [size, view] of Object.entries(SIZES)) for (const [game, moments] of Object.entries(GAMES)) {
      if (only.length && !only.includes(game)) continue;
      const page = await lab.open(`play=${game}&seed=3&project=none&room=0`, view); await page.phase(['start', 'failed']); await page.settled();
      const rows = await page.evaluate(async ({ moments, shares, places }) => {
        const p = window.__exp.play, { camera } = p.context.stage, { renderer } = p.context, canvas = renderer.domElement, V = camera.position.constructor, w = innerWidth, h = innerHeight, flat = document.createElement('canvas'), pen = flat.getContext('2d', { willReadFrequently: true }), side = Math.round(0.09 * w); flat.width = flat.height = side;
        const patch = ([x, y]) => { const k = canvas.width / w; pen.drawImage(canvas, (x * w - side / 2) * k, (y * h - side / 2) * k, side * k, side * k, 0, 0, side, side); const d = pen.getImageData(0, 0, side, side).data, l = new Float32Array(side * side); for (let i = 0; i < l.length; i++) l[i] = 0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]; return l; };
        const all = [], names = Object.keys(places), look = () => { camera.updateMatrixWorld(); return names.map((n) => patch(places[n])); };
        p.manual(true); p.start({ countdown: false }); p.bot(1); let at = 0;
        for (const t of shares || moments) {
          if (shares) { const goal = t * p.state.length; for (let k = 0; k < 9000 && p.state.distance < goal - 25 && !p.state.done; k++) p.step(1 / 60, { draw: false }); for (let k = 0; k < 300 && p.state.distance < goal; k++) p.step(1 / 60); at = p.state.time; } else { p.step(t - at, { draw: false }); at = t; for (let k = 0; k < 40; k++) { p.step(1 / 60); at += 1 / 60; } } const flow = names.map(() => 0), seen = names.map(() => 0), many = 6; let before = look(), cam = camera.clone(); cam.updateMatrixWorld(); const place = () => p.state?.cars?.[0]?.z ?? 0; // (FULL THROTTLE's road climbs)
         
          for (let k = 0; k < many; k++) { p.step(1 / 60); at += 1 / 60; const now = look(); names.forEach((n, i) => { const [x, y] = places[n], ray = new V(2 * x - 1, 1 - 2 * y, 0.5).unproject(cam).sub(cam.position), floor = place(), far = (floor - cam.position.y) / ray.y; if (far > 0) { const q = cam.position.clone().addScaledVector(ray, far).project(camera); flow[i] += Math.hypot((q.x - (2 * x - 1)) * w / 2, (q.y - (1 - 2 * y)) * h / 2) / many; } let d = 0; for (let j = 0; j < now[i].length; j++) d += Math.abs(now[i][j] - before[i][j]); seen[i] += d / now[i].length / many; }); before = now; cam = camera.clone(); cam.updateMatrixWorld(); }
          const s = p.state, v = s.car?.speed ?? s.cars?.[0]?.speed; all.push({ t, kmh: +(3.6 * v).toFixed(0), fov: +camera.fov.toFixed(1), high: +camera.position.y.toFixed(2), flow: Object.fromEntries(names.map((n, i) => [n, +flow[i].toFixed(1)])), seen: Object.fromEntries(names.map((n, i) => [n, +seen[i].toFixed(1)])) }); if (p.phase === 'done' || s.done) break;
        }
        return all;
      }, { moments, shares: process.env.SHARES?.split(',').map(Number), places: PLACES[size] }); all.push({ size, game, rows }); console.log(`${size} ${game}`); for (const r of rows) console.log(`  ${String(r.t).padStart(5)}  ${(r.kmh / 216).toFixed(2)} m ${String(r.kmh).padStart(4)} km/h  lens ${r.fov}  eye ${r.high} m | flow ${Object.entries(r.flow).map(([n, v]) => `${n} ${v}`).join(', ')} | seen ${Object.entries(r.seen).map(([n, v]) => `${n} ${v}`).join(', ')}`); if (page.errors.length) console.log(page.errors.slice(0, 3)); await page.context().close();
    }
  } finally { await lab.close(); }
  if (out) fs.writeFileSync(out, JSON.stringify(all, null, 1));
})().catch((error) => { console.error(error); process.exit(1); });
