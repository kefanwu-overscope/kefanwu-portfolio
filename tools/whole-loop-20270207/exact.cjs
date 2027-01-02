'use strict';
// node exact.cjs [px per photograph px]: part number, depth and normal of the standing-apart pose without the cage (pkg/apart.f32, the drawing), with it (pkg/open.f32) and of the assembled one (pkg/whole.f32)
const { open } = require('./passes.cjs'), R = require('./rig.cjs'), fs = require('fs'); (async () => { const k = +(process.argv[2] || 3), o = await open(), width = (R.BOX[2] - R.BOX[0]) * k, sizes = {};
  for (const [name, off] of [['apart', R.bare(R.offsets(1, 1))], ['open', R.offsets(1, 1)], ['whole', {}]]) sizes[name] = await o.page.evaluate((a) => exact(a), { box: R.BOX, width, offsets: off, save: `pkg/${name}.f32` });
  const stress = await o.page.evaluate((a) => field(a), { box: R.BOX, width, offsets: R.bare(R.offsets(1, 1)), save: 'pkg/stress.png' }); console.log('stress', JSON.stringify(stress));
  const names = await o.page.evaluate(() => names); fs.writeFileSync('pkg/exact.json', JSON.stringify({ k, box: R.BOX, sizes, names, stress, offsets: R.offsets(1, 1) })); console.log(sizes, o.trouble); await o.close(); })();
