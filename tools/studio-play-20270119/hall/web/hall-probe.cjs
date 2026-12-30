// One view of the web hall, and the same with something changed: what does this lamp, that surface do?
//   node hall-probe.cjs <out folder> "<query>@1440x900x1.6667" <name>=<javascript> ...      in the script: hall, renderer, camera, scene, mesh(name), shared, THREE's objects as they are
const path = require('node:path'), fs = require('node:fs'), { bench } = require('./hall-bench.cjs');
(async () => {
  const [out, view, ...tries] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const lab = await bench();
  try {
    const [query, size = '1440x900'] = view.split('@'), [, w, h, r = 1, p] = /^(\d+)x(\d+)(?:x([\d.]+))?(p)?$/.exec(size), page = await lab.open(`?walk=0&${query}`, { width: +w, height: +h, ratio: +r, phone: !!p });
    await page.waitForFunction(() => window.__hall.hall?.settled, null, { timeout: 60000 }); await page.waitForTimeout(400);
    for (const one of ['as-it-is=0', ...tries]) {
      const cut = one.indexOf('='), name = one.slice(0, cut), said = await page.evaluate(async (code) => { const { hall, renderer, camera } = window.__hall, { scene } = hall, { shared } = hall.kit, meshes = []; scene.traverse((o) => { if (o.isMesh) meshes.push(o); }); const mesh = (n) => meshes.filter((o) => o.name === n || o.userData.item === n);
        const got = await new Function('hall', 'renderer', 'camera', 'scene', 'shared', 'mesh', 'meshes', `return (async () => { ${code} })()`)(hall, renderer, camera, scene, shared, mesh, meshes); hall.touch(); hall.draw(); return got === undefined ? '' : JSON.stringify(got); }, one.slice(cut + 1));
      if (said.startsWith('"data:image')) { fs.writeFileSync(path.join(out, `${name}.png`), Buffer.from(JSON.parse(said).split(',')[1], 'base64')); console.log(name); continue; } // a picture made by the script itself
      await page.screenshot({ path: path.join(out, `${name}.png`) }); console.log(name, said.slice(0, 1500)); if (page.errors.length) { console.log([...new Set(page.errors)].slice(0, 5).join('\n').slice(0, 2000)); page.errors.length = 0; }
    }
  } finally { await lab.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
