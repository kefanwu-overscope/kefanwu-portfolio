// Where a part's large flat faces look for their reflection, beat by beat: in [right, up, toward the eye], the axes the strips of a
// stage light are given in (project-tour-stage-20270118.js). A strip that hangs there turns the whole plate white; one 20 to 40 degrees
// beside it leaves the plate dark and lights its bevels.
//   node mirror.cjs <root> <key> <part name> [part name ...]
const path = require('path'), { serve, chrome } = require('./serve.cjs');
(async () => {
  const [root, key, ...names] = process.argv.slice(2), site = await serve(path.resolve(root)), browser = await chrome();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${site.url}/case-study.html?project=${key}`);
  await page.waitForFunction(() => window.__caseTour?.timeline && window.__caseTourRender?.getState().frames.renders > 0, null, { timeout: 90000 });
  const beats = await page.evaluate(() => window.__caseTour.timeline.beats.map(({ id, start, end }) => ({ id, start, end })));
  for (const { id, start, end } of beats) for (const f of [0.2, 0.55, 0.9]) {
    await page.evaluate((t) => { window.__caseTour.seekTime(t); window.__caseTour.pause(); }, start + f * (end - start));
    await page.waitForFunction(() => !window.__caseTourRender.getState().deferred, null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(250);
    console.log(id.padEnd(12), f, await page.evaluate((list) => {
      const { parts, camera } = window.__caseTourRender.stageScene(), axis = (k) => { const e = camera.matrixWorld.elements; return [e[4 * k], e[4 * k + 1], e[4 * k + 2]]; };
      const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], view = [0, 1, 2].map(axis);
      return list.map((name) => {
        const part = parts.find((own) => own.name === name);
        if (!part || !part.object.visible) return `${name}: not there`;
        const at = part.object.geometry.attributes.position, index = part.object.geometry.index, m = part.object.matrixWorld.elements, bins = new Map();
        const point = (i) => { const k = index ? index.getX(i) : i, p = [at.getX(k), at.getY(k), at.getZ(k)]; return [0, 1, 2].map((c) => m[c] * p[0] + m[4 + c] * p[1] + m[8 + c] * p[2] + m[12 + c]); };
        for (let i = 0; i < (index ? index.count : at.count); i += 3) {
          const [a, b, c] = [point(i), point(i + 1), point(i + 2)], u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
          const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], own = view.map((e) => dot(n, e)), area = Math.hypot(...own);
          if (own[2] <= 0 || !area) continue;
          const word = own.map((x) => Math.round(x / area * 20) / 20).join(); bins.set(word, (bins.get(word) || 0) + own[2]);
        }
        const all = [...bins].sort((p, q) => q[1] - p[1]), whole = all.reduce((sum, own) => sum + own[1], 0);
        if (!all.length) return `${name}: nothing faces the eye`;
        // (the largest face, and the next two where they are a tenth of the part or more)
        return `${name}: ${all.slice(0, 3).filter((own, i) => !i || own[1] > whole / 10).map(([word]) => {
          const n = word.split(',').map(Number), l = Math.hypot(...n), [x, y, z] = n.map((e) => e / l);
          return `[${[2 * z * x, 2 * z * y, 2 * z * z - 1].map((e) => e.toFixed(2)).join(', ')}]`;
        }).join(' ')}`;
      }).join('  ');
    }, names));
  }
  await browser.close(); site.close();
})().catch((error) => { console.error(error); process.exit(1); });
