// Pictures of the web hall.   node hall-shoot.cjs <out folder> <name>=<query>[@WIDTHxHEIGHT[xRATIO][p]] ...      p: a phone
//   node hall-shoot.cjs E:/.../pictures/hallweb "wide=camera=wide&level=3@1440x900"  "phone=camera=phone&level=1@390x844x2p"
const path = require('node:path'), fs = require('node:fs'), { bench } = require('./hall-bench.cjs');
(async () => {
  const [out, ...jobs] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const lab = await bench();
  try {
    for (const job of jobs) {
      const name = job.slice(0, job.indexOf('=')), [query, size = '1440x900'] = job.slice(job.indexOf('=') + 1).split('@'), [, w, h, r = 1, p] = /^(\d+)x(\d+)(?:x([\d.]+))?(p)?$/.exec(size), page = await lab.open(`?walk=0&${query}`, { width: +w, height: +h, ratio: +r, phone: !!p });
      await page.waitForFunction(() => window.__hall.hall?.settled, null, { timeout: 60000 }).catch(() => console.log(name, 'not settled')); await page.waitForTimeout(400);
      const info = await page.evaluate(() => { const { hall, renderer } = window.__hall; hall.draw(); return { level: hall.level, full: hall.full, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, programs: renderer.info.programs.length, memory: { ...renderer.info.memory }, canvas: [renderer.domElement.width, renderer.domElement.height], measured: hall.measured }; });
      await page.screenshot({ path: path.join(out, `${name}.png`) }); console.log(name, JSON.stringify(info)); if (page.errors.length) console.log([...new Set(page.errors)].slice(0, 8).join('\n').slice(0, 3000)); await page.context().close();
    }
  } finally { await lab.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
