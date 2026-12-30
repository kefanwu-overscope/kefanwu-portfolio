// Numbers of the web hall: bytes until the first picture, triangles, drawings, frames.
//   node hall-measure.cjs <out.json> [bytes] [frames] [walk] [turn] [free] [levels]      without words: bytes and frames
// `walk`: once from the door to the back at walking pace, looking to both sides: every zone comes in, published models too, and what
// mirrors is taken anew; the worst frame counts, and `slow` names each above 50 ms: metres walked, its length, and how much of it this page's own scripts took. `turn`: standing at ten places, eight ways each: the most triangles and drawings.
// Frames: the camera looks round and takes a few steps for 6 s, a measure repeated three times, the middle one counts. `free`: the browser
// draws as fast as it can (no waiting for the screen), which tells how much room is left. The 4x slowdown slows the processor only:
// the graphics card here stays a fast one, so nothing in here speaks for a real phone's graphics chip.
// `levels`: what one finished frame costs at each level (hall.measure()), the numbers behind COST in hall-quality.js.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { bench, ROOT } = require('./hall-bench.cjs');
const [out, ...want] = process.argv.slice(2), does = (what) => !want.length ? ['bytes', 'frames'].includes(what) : want.includes(what), result = { when: new Date().toISOString(), bytes: {}, frames: [], walk: {}, turn: {}, levels: {} };
const SIZES = { computer: { width: 1440, height: 900 }, phone: { width: 390, height: 844, ratio: 3, phone: true } }, middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1], share = (list, q) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))], two = (v) => Math.round(v * 100) / 100;

const kindOf = (url) => (/vendor\/three/.test(url) ? 'three.js' : /\.(js|mjs)$/.test(url) ? 'scripts' : /\.(css|html)$|woff2|layout\.json/.test(url) ? 'bench page, style, fonts, layout' : /manifest\.json/.test(url) ? 'manifest' : /light/.test(url) ? 'light maps' : /\.far\./.test(url) ? 'far copies' : /pic\//.test(url) ? 'pictures' : /20270122\/hall\/.*\.glb/.test(url) ? 'near copies' : 'models');
// The bench's server sends everything as it lies on the disk; the site's host zips text on the way, so text counts zipped here.
const wire = (url) => { const data = fs.readFileSync(path.join(ROOT, url)); return /\.(js|mjs|css|html|json)$/.test(url) ? zlib.gzipSync(data, { level: 6 }).length : data.length; };
// From the approved picture's camera, and from where the walk begins (its view is another one, so it may fetch something else first).
async function bytes(lab, name, start) {
  lab.log.length = 0; const size = name; if (start) name += ', walk'; const page = await lab.open(start ? '?numbers=0' : `?numbers=0&walk=0&camera=${name === 'phone' ? 'phone' : 'wide'}`, SIZES[size]); await page.waitForFunction(() => window.__hall.hall?.settled, null, { timeout: 90000 }).catch(() => {});
  const { mark, loaded } = await page.evaluate(() => ({ mark: performance.getEntriesByName('hall-first')[0]?.startTime, loaded: performance.getEntriesByType('resource').map((r) => [decodeURIComponent(new URL(r.name).pathname), r.responseEnd]) }));
  const groups = { first: {}, later: {} }, seen = new Set(); for (const [url, end] of [['/tools/studio-play-20270119/hall/web/hall-lab.html', 0], ...loaded]) { if (seen.has(url) || url.startsWith('/pictures/')) continue; seen.add(url); let size; try { size = wire(url); } catch { continue; } const g = groups[end <= mark ? 'first' : 'later']; g[kindOf(url)] = (g[kindOf(url)] || 0) + size; }
  const sum = (g) => Object.values(g).reduce((a, b) => a + b, 0); result.bytes[name] = { firstPicture: sum(groups.first), afterwards: sum(groups.later), first: groups.first, later: groups.later, markMs: Math.round(mark), errors: page.errors.filter((e) => !/X4122|Program Info/.test(e)) }; await page.context().close();
}

async function frames(lab, name, query, { slow = 0, free = false } = {}) {
  const page = await lab.open(`?still=0&walk=0&camera=${name === 'phone' ? 'phone' : 'wide'}&${query}`, { ...SIZES[name], slow }); await page.waitForFunction(() => window.__hall.hall?.settled, null, { timeout: 90000 }).catch(() => {});
  const info = await page.evaluate(() => { const { hall, renderer } = window.__hall; hall.draw(); const all = { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }; renderer.info.reset(); if (hall.mirror.target) hall.mirror.draw(renderer, hall.scene, window.__hall.camera); return { level: hall.level, measured: hall.measured, canvas: [renderer.domElement.width, renderer.domElement.height], ...all, mirror: { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls } }; });
  const runs = []; for (let run = 0; run < 3; run++) {
    const got = await page.evaluate(async () => { // look round to both sides and take 1.5 m forward and back
      const lab = window.__hall, start = lab.camera.position.clone(), turn = lab.camera.quaternion.clone(), e = new lab.THREE.Euler().setFromQuaternion(turn, 'YXZ'); let t = 0, most = [0, 0]; lab.gaps.length = lab.cpu.length = lab.gpu.length = 0; lab.timing = true;
      lab.drive = (dt) => { t += dt; lab.camera.position.set(start.x + 0.3 * Math.sin(t * 0.9), start.y, start.z - 0.75 * (1 - Math.cos(t * 1.05))); lab.camera.rotation.set(e.x, e.y + 0.6 * Math.sin(t * 1.05), 0, 'YXZ'); const { render } = lab.renderer.info; if (render.triangles > most[0]) most[0] = render.triangles; if (render.calls > most[1]) most[1] = render.calls; };
      await new Promise((yes) => setTimeout(yes, 6000)); lab.drive = null; lab.timing = false; lab.camera.position.copy(start); lab.camera.quaternion.copy(turn); return { gaps: lab.gaps.slice(3), cpu: lab.cpu.slice(3), gpu: lab.gpu.slice(3), most, level: lab.hall.level };
    });
    runs.push({ gap: middle(got.gaps), late: got.gaps.filter((v) => v > 34).length / got.gaps.length, p95: share(got.gaps, 0.95), cpu: middle(got.cpu), cpu95: share(got.cpu, 0.95), gpu: got.gpu.length ? middle(got.gpu) : null, most: got.most, level: got.level, count: got.gaps.length });
  }
  const one = [...runs].sort((a, b) => a.gap - b.gap)[1], line = { size: name, slowdown: slow || 1, free, query, ...info, levelAfter: one.level, framesPerSecond: two(1000 / one.gap), p95ms: two(one.p95), over34ms: `${two(one.late * 100)} %`, processorMs: two(one.cpu), processorP95: two(one.cpu95), cardMs: one.gpu === null ? null : two(one.gpu), mostTriangles: Math.max(...runs.map((r) => r.most[0])), mostCalls: Math.max(...runs.map((r) => r.most[1])), errors: page.errors.filter((e) => !/X4122|Program Info/.test(e)).slice(0, 3) };
  result.frames.push(line); console.log(JSON.stringify(line)); await page.context().close();
}

async function levels(lab, name, slow) {
  const page = await lab.open(`?still=0&walk=0&camera=${name === 'phone' ? 'phone' : 'wide'}&level=2`, { ...SIZES[name], slow }); await page.waitForFunction(() => window.__hall.hall?.settled, null, { timeout: 90000 }).catch(() => {});
  const ms = await page.evaluate(async () => { const { hall } = window.__hall, out = [[], [], [], []]; for (let round = 0; round < 3; round++) for (let level = 0; level < 4; level++) { hall.setLevel(level); await new Promise((yes) => setTimeout(yes, 1800)); out[level].push(hall.measure(15)); } return out.map((list) => list.sort((a, b) => a - b)[1]); });
  result.levels[`${name}${slow ? ` ${slow}x` : ''}`] = ms.map(two); console.log('levels', name, slow || 1, ms.map(two).join(' '), 'against level 2:', ms.map((v) => two(v / ms[2])).join(' ')); await page.context().close();
}

const settled = (page) => page.waitForFunction(() => window.__hall.hall?.settled, null, { timeout: 90000 }).catch(() => {}), fails = (page) => page.errors.filter((e) => !/X4122|Program Info/.test(e));
async function walk(lab, name, slow) {
  const page = await lab.open(`?still=0&walk=0&camera=${name === 'phone' ? 'phone' : 'wide'}`, { ...SIZES[name], slow }); await settled(page);
  const got = await page.evaluate(async () => {
    const lab = window.__hall, { hall, camera } = lab, path = [[0.2, 0.8], [0.3, 5], [-0.6, 7.4], [-2.4, 11.6], [-1.2, 14], [0.4, 16.4]], long = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), all = long.reduce((a, b) => a + b, 0), levels = new Set([hall.level]); let s = 0, most = [0, 0], cubes = 0, sky = hall.kit.shared.sky.value; lab.gaps.length = 0;
    const slow = [], tasks = [], seen = new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push([e.startTime, e.duration]); }); try { seen.observe({ entryTypes: ['longtask'] }); } catch {}
    await new Promise((done) => { lab.drive = (dt) => { if (s && lab.gaps.at(-1) > 50) slow.push([performance.now(), Math.round(lab.gaps.at(-1)), Math.round(s * 10) / 10]); s += dt * 1.4; let r = s, i = 0; while (i < long.length - 1 && r > long[i]) r -= long[i++]; const k = Math.min(1, r / long[i]), [p, q] = [path[i], path[i + 1]]; camera.position.set(p[0] + (q[0] - p[0]) * k, 1.65, -(p[1] + (q[1] - p[1]) * k)); camera.rotation.set(0.02, 0.5 * Math.sin(s * 0.7), 0, 'YXZ'); levels.add(hall.level); if (sky !== hall.kit.shared.sky.value) { sky = hall.kit.shared.sky.value; cubes++; } const { triangles, calls } = lab.renderer.info.render; most = [Math.max(most[0], triangles), Math.max(most[1], calls)]; if (s > all) { lab.drive = null; done(); } }; });
    seen.disconnect(); return { metres: all, gaps: lab.gaps.slice(3), most, cubes, levels: [...levels], slow: slow.map(([at, ms, way]) => ({ way, ms, own: Math.round(tasks.filter(([from, long]) => from + long > at - ms && from < at).reduce((q, [from, long]) => q + Math.min(at, from + long) - Math.max(at - ms, from), 0)) })) };
  });
  const { gaps } = got; result.walk[`${name}${slow ? ` ${slow}x` : ''}`] = { metres: two(got.metres), medianMs: two(middle(gaps)), p95ms: two(share(gaps, 0.95)), worstMs: two(Math.max(...gaps)), over50ms: gaps.filter((v) => v > 50).length, frames: gaps.length, mostTriangles: got.most[0], mostCalls: got.most[1], cubes: got.cubes, levels: got.levels, slow: got.slow, errors: fails(page) }; console.log('walk', name, slow || 1, JSON.stringify(result.walk[`${name}${slow ? ` ${slow}x` : ''}`])); await page.context().close();
}
async function turn(lab, name, level) {
  const page = await lab.open(`?still=0&walk=0&level=${level}&camera=${name === 'phone' ? 'phone' : 'wide'}`, SIZES[name]); await settled(page);
  const views = await page.evaluate(async () => { const { hall, camera, renderer } = window.__hall, out = []; for (const [x, y] of [[0.2, 1.1], [0.3, 3], [0.3, 5], [-0.6, 7.4], [-2.4, 11.6], [-1.2, 14], [0.4, 16.4], [3, 9], [3.5, 14], [-4, 6]]) for (let h = 0; h < 8; h++) { camera.position.set(x, 1.65, -y); camera.rotation.set(0, h * Math.PI / 4, 0, 'YXZ'); const t = performance.now(); do await new Promise(requestAnimationFrame); while (performance.now() - t < 350 || !hall.settled && performance.now() - t < 4000); hall.draw(); const { triangles, calls } = renderer.info.render; out.push([triangles, calls, `${x},${y},${h * 45}`]); } return out; });
  const most = (i) => views.reduce((a, b) => (b[i] > a[i] ? b : a)); result.turn[`${name}, level ${level}`] = { views: views.length, triangles: most(0), calls: most(1), over200k: views.filter((v) => v[0] > 200e3).length, over350k: views.filter((v) => v[0] > 350e3).length, over150calls: views.filter((v) => v[1] > 150).length }; console.log('turn', name, level, JSON.stringify(result.turn[`${name}, level ${level}`])); await page.context().close();
}

(async () => {
  if (!fs.existsSync(require('node:path').resolve(__dirname, '../../../../../tmp/BROWSER_OK'))) { console.log('Another run has the browser: nothing measured.'); return; }
  const lab = await bench(); try {
    if (does('bytes')) { for (const name of ['computer', 'phone']) for (const start of [false, true]) await bytes(lab, name, start); for (const [name, got] of Object.entries(result.bytes)) console.log(name, JSON.stringify(got)); }
    if (does('frames')) for (const [name, query, slow] of [['computer', '', 0], ['computer', 'level=3', 0], ['computer', 'level=3&mirror=0', 0], ['phone', '', 4], ['phone', 'level=1', 4], ['phone', 'level=1&mirror=0', 4], ['phone', 'level=0', 4]]) await frames(lab, name, query, { slow });
    if (does('walk')) for (const [name, slow] of [['computer', 0], ['phone', 4]]) await walk(lab, name, slow);
    if (does('turn')) for (const [name, level] of [['computer', 3], ['phone', 1]]) await turn(lab, name, level);
    if (does('levels')) for (const [name, slow] of [['computer', 0], ['phone', 4]]) await levels(lab, name, slow);
  } finally { await lab.close(); }
  if (does('free')) { const wide = await bench({ args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'] }); try { for (const [name, query, slow] of [['computer', 'level=3', 0], ['computer', 'level=3&mirror=0', 0], ['computer', 'level=2', 0], ['computer', 'level=1', 0], ['computer', 'level=0', 0], ['phone', 'level=1', 4], ['phone', 'level=1&mirror=0', 4], ['phone', 'level=0', 4]]) await frames(wide, name, query, { slow, free: true }); } finally { await wide.close(); } }
  if (out) fs.writeFileSync(out, JSON.stringify(result, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });
