// node surfaces.mjs [folder]: the hall's three real surfaces (cloth and covering of the amplifiers, leather of the bench), grey, as files that repeat without a seam, and their place in the manifest.
// The pictures they are made from were drawn with AI (Higgsfield) and made to repeat here; they are no photographs of real things. Only their grain is used: every colour stays the hall's own.
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { OUT, REPO, save } from './lib.mjs';
const sharp = createRequire(process.env.PLAYWRIGHT_MODULE + '/')('sharp'), from = process.argv[2] || path.join(REPO, '../tmp/light/higgs/ready/hall'), file = path.join(OUT, 'manifest.json'), manifest = JSON.parse(fs.readFileSync(file, 'utf8')), touch = {};
fs.mkdirSync(path.join(OUT, 'touch'), { recursive: true });
for (const [name, source, size, quality] of [['Cloth', 'hall-grille-cloth-colour', 512, 60], ['Cover', 'hall-amp-covering-height', 256, 74], ['Leather', 'hall-leather-green-height', 256, 74]]) {
  const image = await sharp(path.join(from, source + '.webp')).resize({ width: size }).greyscale().webp({ quality, effort: 6 }).toBuffer(), to = `touch/${name.toLowerCase()}.webp`; save(path.join(OUT, to), image); touch[name] = { file: to, bytes: image.length }; console.log(to, image.length);
}
manifest.touch = touch; save(file, JSON.stringify(manifest));
