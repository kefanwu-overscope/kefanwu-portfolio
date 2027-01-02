'use strict';
// A model of the site, in any state of its motion, by the site's own code: a GLB, a table of finishes, the exact camera, and today's picture.
//   node export.cjs steering cover                              the homepage cover's pose, 1800 x 1200            -> pkg/steering/cover/
//   node export.cjs steering card --card card --frames 0-149:150 [--size 1280x854]     a card's movement, frame by frame
//   node export.cjs steering card --progress 0,0.25,0.5         the package's own stored movement
//   node export.cjs steering tour --tour 0,2.5,158 --view 1440x900@1                   the project page's tour at these seconds
const fs = require('fs'), path = require('path'), { serve, chrome, ROOT } = require('./lib.cjs');
const [key, set, ...rest] = process.argv.slice(2), flag = (n, d) => { const i = rest.indexOf(`--${n}`); return i < 0 ? d : rest[i + 1]; };
if (!key || !set) { console.error('node export.cjs <key> <name of the set> [...]'); process.exit(1); }
const folder = path.join(ROOT, 'pkg', key); fs.mkdirSync(path.join(folder, set), { recursive: true });
(async () => {
  const site = await serve(folder);
  const tour = flag('tour'), view = /^(\d+)x(\d+)@([\d.]+)$/.exec(flag('view', '1440x900@1'));
  const { browser, page, trouble } = await chrome(tour ? { viewport: { width: +view[1], height: +view[2] }, deviceScaleFactor: +view[3] } : {});
  try {
    if (!tour) {
      let states = [{ label: 'cover' }]; const frames = flag('frames'), progress = flag('progress');
      if (frames) { const [range, n] = frames.split(':'), list = range.split(',').flatMap((r) => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); }); states = list.map((f) => ({ label: `f${String(f).padStart(4, '0')}`, card: flag('card', 'card'), at: f / (n - 1), ids: rest.includes('--ids') })); }
      else if (progress) states = progress.split(',').map((p) => ({ label: `p${p}`, progress: +p }));
      const query = { key, set, size: flag('size', '1800x1200'), states: JSON.stringify(states), ...(flag('manifest') ? { manifest: flag('manifest') } : {}) };
      await page.goto(`${site.origin}/__ray/export.html?${new URLSearchParams(query)}`); await page.waitForFunction(() => window.__done, null, { timeout: 60000 });
      const result = await page.evaluate(() => window.__done); if (!result.ok) throw new Error(result.error);
    } else {
      await page.goto(`${site.origin}/case-study.html?project=${key}&arrival=off${flag('query') ? `&${flag('query')}` : ''}`);
      await page.waitForFunction(() => window.__caseTour?.getState().ready && !window.__caseTourRender?.getState().deferred && window.__rayFrame, null, { timeout: 60000 });
      await page.evaluate(() => { __caseTour.pause(); scrollTo({ top: 0, behavior: 'instant' }); });
      await page.evaluate(async () => { window.__dump = (await import('/__ray/dump.js')).createDump(); });
      for (const t of tour.split(',').map(Number)) {
        await page.evaluate((t) => __caseTour.seekTime(t), t); await page.waitForTimeout(700);
        await page.evaluate((label) => { __dump.frame(label, __rayFrame); }, `t${t}`);
        await page.screenshot({ path: path.join(folder, set, `t${t}.page.png`) });
      }
      await page.evaluate(async ({ key, set }) => { const { glb, table } = __dump.files({ key, set, commit: '22fa3a59', mode: 'tour' }); for (const [n, d] of [['model.glb', glb], ['model.json', table]]) await fetch(`/__save/${set}/${n}`, { method: 'POST', body: d }); }, { key, set });
    }
    if (trouble.length) console.warn('page said:', trouble.slice(0, 5));
    const table = JSON.parse(fs.readFileSync(path.join(folder, set, 'model.json'), 'utf8'));
    console.log(`${key}/${set}: ${table.frames.length} frames, ${table.frames[0].parts.length} parts, ${table.meshes.length} meshes, ${table.materials.length} finishes, glb ${(fs.statSync(path.join(folder, set, 'model.glb')).size / 1e6).toFixed(1)} MB`);
    for (const m of table.materials) console.log(' ', m.name, m.color?.map((x) => +x.toFixed(4)).join(' '), 'metal', m.metalness, 'rough', m.roughness, m.opacity < 1 ? `opacity ${m.opacity}` : '');
  } finally { await browser.close(); site.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
