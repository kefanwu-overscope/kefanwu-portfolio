// node screens-put.mjs screen-weld-8,screen-scan2      new pictures of games (screens.cjs) into the hall without its scene: only their WebP files and their rows in the manifest.
// The words are the names the machines ask for (the left ones of SCREENS in pictures.mjs). A picture that is online never changes: give it a new name there first.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { OUT, save } from './lib.mjs'; import { SCREENS, crop } from './pictures.mjs';
const sharp = createRequire(process.env.PLAYWRIGHT_MODULE + '/')('sharp'), file = path.join(OUT, 'manifest.json'), M = JSON.parse(fs.readFileSync(file, 'utf8')); fs.mkdirSync(path.join(OUT, 'pic'), { recursive: true });
for (const name of process.argv[2].split(',')) {
  const own = SCREENS[name], row = M.pictures[name]; if (!own || !row) throw new Error(`no such screen: ${name}`);
  let q = sharp(own.from).extract(crop(await sharp(own.from).metadata(), own)).resize({ width: 1024 }); if (own.soft) q = sharp(await q.png().toBuffer()).blur(own.soft);
  const big = await q.webp({ quality: own.fine, effort: 6 }).toBuffer({ resolveWithObject: true }), low = await sharp(big.data).resize({ width: Math.round(big.info.width / 2) }).webp({ quality: own.less, effort: 6, smartSubsample: true }).toBuffer();
  save(path.join(OUT, `pic/${own.as}.webp`), big.data); save(path.join(OUT, `pic/${own.as}-s.webp`), low); Object.assign(row, { file: `pic/${own.as}.webp`, bytes: big.data.length, size: [big.info.width, big.info.height], small: `pic/${own.as}-s.webp`, smallBytes: low.length }); console.log(name, big.data.length, low.length);
}
fs.writeFileSync(file, JSON.stringify(M));
