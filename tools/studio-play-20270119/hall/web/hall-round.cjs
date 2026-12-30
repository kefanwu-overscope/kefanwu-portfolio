// The visitor's round: pictures of every machine from its player's place, from 1.5 m, from across the hall and from both sides, all in one page of the browser.
//   node hall-round.cjs <out folder> [player,near,far,left,right,back,room] [item,item|all] [1440x900|390x844x3p|844x390x3p] [query, such as level=0] [sheets]
// room: the corners, the ceiling and the floor. sheets: also sheets of six, which are quicker to look through. In the log: level, triangles, drawings and what gave way.
const path = require('node:path'), fs = require('node:fs'), { bench, ROOT } = require('./hall-bench.cjs'), { createRequire } = require('node:module'), sharp = createRequire(process.env.PLAYWRIGHT_MODULE + '/')('sharp');
const layout = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/studio-play-20270119/hall/layout.json'), 'utf8')), IN = [-8.1, .5, 8.1, 21.7];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), blocked = ([x, y], own) => layout.items.some(({ id, solid, footprint: f }) => solid && id !== own && f.every((p, i) => { const q = f[(i + 1) % f.length], s = f.reduce((sum, a, k) => { const b = f[(k + 1) % f.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0); return ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) * Math.sign(s) / Math.hypot(q[0] - p[0], q[1] - p[1]) > -.35; })); // a visitor is 0.35 m thick
function views(want, only) {
  const list = [];
  for (const item of layout.items) {
    const at = item.play || item.look; if (!at || only && !only.includes(item.id)) continue; const { center, width, depth } = item.box, look = at.look, way = Math.atan2(at.stand[0] - look[0], at.stand[1] - look[1]), turn = -item.turn * Math.PI / 180, height = Math.min(2.2, item.height) * .55;
    // out: metres from the box in a direction (degrees from the player's side), stepping aside or closer where something stands there
    const from = (degrees, metres) => { const a = (item.kind === 'game' && item.form !== 'pool' ? Math.PI + turn : way) + degrees * Math.PI / 180, dir = [Math.sin(a), Math.cos(a)], own = Math.abs(Math.cos(a - turn)) * depth / 2 + Math.abs(Math.sin(a - turn)) * width / 2; for (let m = metres; m > .4; m -= .25) { const p = [center[0] + dir[0] * (own + m), center[1] + dir[1] * (own + m)]; if (p[0] > IN[0] && p[0] < IN[2] && p[1] > IN[1] && p[1] < IN[3] && !blocked(p, item.id)) return p; } return null; };
    const add = (name, p, eye, target) => { if (p && want.includes(name)) list.push({ name: `${item.id}-${name}`, at: [...p, eye], look: target }); }, middle = [center[0], center[1], height];
    add('player', at.stand, at.eye || 1.65, look); add('near', from(0, 1.5), 1.65, middle); add('far', from(0, 6.5), 1.65, middle); add('left', from(58, 1.4), 1.65, middle); add('right', from(-58, 1.4), 1.65, middle); add('back', from(180, 1.2), 1.65, middle);
  }
  if (want.includes('room')) for (const [name, at, look] of [['door-left', [0, 1.2, 1.65], [-6, 4, 1.6]], ['door-right', [0, 1.2, 1.65], [6, 4, 1.6]], ['door-behind', [0, 5.6, 1.65], [0, 0, 1.8]], ['corner-front-left', [-3.5, 4.2, 1.65], [-8.5, 0, 1.2]], ['corner-front-right', [3.2, 3.6, 1.65], [8.5, 0, 1.4]], ['corner-back-left', [-4.6, 19.4, 1.65], [-8.5, 22, 1.2]], ['corner-back-right', [4.6, 19, 1.65], [8.5, 22, 1.4]], ['ceiling-front', [0, 3.4, 1.65], [0, 7, 4.6]], ['ceiling-middle', [-2.4, 11.6, 1.65], [0, 14.6, 4.4]], ['ceiling-back', [1, 19.8, 1.65], [0, 16, 4.4]], ['floor-front', [0.3, 3.2, 1.65], [0.2, 5, 0]], ['floor-back', [0.6, 15.4, 1.65], [0.2, 17.6, 0]], ['wall-left', [-4.8, 11, 1.65], [-8.5, 11, 1.6]], ['wall-right', [5, 11, 1.65], [8.5, 11, 1.6]], ['whole-from-back', [2.4, 20.8, 1.65], [-1, 8, 1.4]]]) list.push({ name: `room-${name}`, at, look });
  return list;
}
(async () => {
  const [out, want = 'player,near,far', items = 'all', size = '1440x900', query = 'level=3', sheets] = process.argv.slice(2), [, w, h, r = 1, p] = /^(\d+)x(\d+)(?:x([\d.]+))?(p)?$/.exec(size); fs.mkdirSync(out, { recursive: true });
  const list = views(want.split(','), items === 'all' ? null : items.split(',')), lab = await bench(), page = await lab.open(`?walk=0&${query}`, { width: +w, height: +h, ratio: +r, phone: !!p }), made = [];
  try {
    for (const { name, at, look } of list) {
      const said = await page.evaluate(async ({ at, look }) => {
        const { hall, camera, renderer, THREE } = window.__hall; camera.position.set(at[0], at[2], -at[1]); camera.up.set(0, 1, 0); camera.lookAt(look[0], look[2], -look[1]); camera.updateMatrixWorld();
        const t = performance.now(), rest = (ms) => new Promise((yes) => setTimeout(yes, ms)); await rest(450); while (!hall.settled && performance.now() - t < 9000) await rest(60); await rest(Math.max(600, 3100 - (performance.now() - t))); /* what gave way in the view before stays so for two seconds */ while (!hall.settled && performance.now() - t < 12000) await rest(60); hall.touch(); hall.frame(.016); hall.draw();
        return { level: hall.level, triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, gave: hall.gave, settled: hall.settled };
      }, { at, look });
      const file = path.join(out, `${name}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 92 }); made.push([name, file]); console.log(name, at.map((v) => v.toFixed(2)).join(','), JSON.stringify(said)); page.errors = page.errors.filter((e) => !/X4122|Program Info/.test(e)); if (page.errors.length) { console.log([...new Set(page.errors)].slice(0, 5).join('\n').slice(0, 1500)); page.errors.length = 0; }
    }
  } finally { await lab.close(); }
  if (sheets) { const across = +w > +h ? 2 : 5, tw = Math.round(2000 / across), th = Math.round(tw * h / w), down = Math.max(1, Math.floor(2000 / th)), each = across * down; for (let i = 0; i < made.length; i += each) { const part = made.slice(i, i + each); await sharp({ create: { width: across * tw, height: Math.ceil(part.length / across) * th, channels: 3, background: '#fff' } }).composite(await Promise.all(part.map(async ([, file], k) => ({ input: await sharp(file).resize(tw - 6, th - 6).toBuffer(), left: (k % across) * tw, top: Math.floor(k / across) * th })))).jpeg({ quality: 88 }).toFile(path.join(out, `sheet-${1 + i / each}.jpg`)); console.log(`sheet-${1 + i / each}`, part.map(([name]) => name).join(' ')); } }
})().catch((e) => { console.error(e); process.exit(1); });
